/**
 * seedReferenceIndex.js
 *
 * One-time CLI script to seed the vector gate reference collection
 * with known IIIT engineering books, question papers, and academic docs.
 *
 * Usage:
 *   node processor/seedReferenceIndex.js <path-to-pdf-or-directory>
 *
 * Examples:
 *   node processor/seedReferenceIndex.js ./reference_docs/
 *   node processor/seedReferenceIndex.js ./reference_docs/DBMS_Textbook.pdf
 *
 * Supports: .pdf, .txt files
 * Recursively scans directories.
 *
 * Env vars respected:
 *   VECTOR_PROVIDER         (default: chroma)
 *   CHROMA_URL              (default: http://localhost:8000)
 *   VECTOR_GATE_THRESHOLD   (default: 0.75)
 */

import { config } from "dotenv";
config();

import fs from "fs";
import path from "path";
import pdfParse from "pdf-parse/lib/pdf-parse.js";
import { getVectorGate } from "./vectorGate/index.js";

// ─── Entry Point ─────────────────────────────────────────────────────────────

const targetPath = process.argv[2];

if (!targetPath) {
    console.error("Usage: node processor/seedReferenceIndex.js <path-to-pdf-or-directory>");
    process.exit(1);
}

const resolvedPath = path.resolve(targetPath);

if (!fs.existsSync(resolvedPath)) {
    console.error(`Path not found: ${resolvedPath}`);
    process.exit(1);
}

console.log("═══════════════════════════════════════════════════");
console.log("  IIIT-ARCHIVE — Reference Index Seeder");
console.log("═══════════════════════════════════════════════════");
console.log(`Provider : ${process.env.VECTOR_PROVIDER || "chroma"}`);
console.log(`Path     : ${resolvedPath}`);
console.log("───────────────────────────────────────────────────\n");

await seed(resolvedPath);

// ─── Core ────────────────────────────────────────────────────────────────────

async function seed(targetPath) {
    const gate = await getVectorGate();

    const files = collectFiles(targetPath);

    if (files.length === 0) {
        console.warn("No supported files found (.pdf or .txt). Nothing seeded.");
        return;
    }

    console.log(`Found ${files.length} file(s) to seed.\n`);

    let successCount = 0;
    let failCount = 0;

    for (const filePath of files) {
        const filename = path.basename(filePath);
        process.stdout.write(`  → Seeding "${filename}" ... `);

        try {
            const text = await extractText(filePath);

            if (!text || text.trim().length < 100) {
                console.log("⚠  Skipped (too little text extracted)");
                failCount++;
                continue;
            }

            const metadata = {
                source: filename,
                type: guessDocumentType(filename),
                seededAt: new Date().toISOString(),
            };

            await gate.addReferenceDocument(text, metadata);
            console.log("✓");
            successCount++;
        } catch (err) {
            console.log(`✗ Error: ${err.message}`);
            failCount++;
        }
    }

    const total = await gate.getCollectionSize();

    console.log("\n───────────────────────────────────────────────────");
    console.log(`Seeding complete.`);
    console.log(`  Succeeded : ${successCount}`);
    console.log(`  Failed    : ${failCount}`);
    console.log(`  Total chunks in collection: ${total}`);
    console.log("═══════════════════════════════════════════════════");
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Recursively collect all .pdf and .txt files from a path.
 */
function collectFiles(targetPath) {
    const stat = fs.statSync(targetPath);

    if (stat.isFile()) {
        return isSupportedFile(targetPath) ? [targetPath] : [];
    }

    // Directory — recurse
    const entries = fs.readdirSync(targetPath, { withFileTypes: true });
    const files = [];

    for (const entry of entries) {
        const fullPath = path.join(targetPath, entry.name);
        if (entry.isDirectory()) {
            files.push(...collectFiles(fullPath));
        } else if (isSupportedFile(fullPath)) {
            files.push(fullPath);
        }
    }

    return files;
}

function isSupportedFile(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    return [".pdf", ".txt"].includes(ext);
}

async function extractText(filePath) {
    const ext = path.extname(filePath).toLowerCase();

    if (ext === ".txt") {
        return fs.readFileSync(filePath, "utf-8");
    }

    if (ext === ".pdf") {
        const buffer = fs.readFileSync(filePath);
        const data = await pdfParse(buffer);
        return data.text;
    }

    throw new Error(`Unsupported file type: ${ext}`);
}

/**
 * Heuristically guess a document type from the filename.
 */
function guessDocumentType(filename) {
    const lower = filename.toLowerCase();
    if (lower.includes("exam") || lower.includes("mid") || lower.includes("final") || lower.includes("quiz")) {
        return "EXAM";
    }
    if (lower.includes("note") || lower.includes("lecture")) {
        return "NOTES";
    }
    if (lower.includes("text") || lower.includes("book")) {
        return "TEXTBOOK";
    }
    if (lower.includes("research") || lower.includes("paper") || lower.includes("survey")) {
        return "RESEARCH";
    }
    return "ACADEMIC";
}
