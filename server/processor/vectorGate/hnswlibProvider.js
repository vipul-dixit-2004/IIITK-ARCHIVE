/**
 * HNSWLibProvider
 *
 * Local in-process vector store using HNSWLib.
 * - Zero extra infra — no separate service needed
 * - Persisted to disk (survives restarts)
 * - ⚠ Not safe for multi-instance deployments (file-lock conflicts)
 *
 * Use this when:
 *   - Running a single Node process
 *   - ChromaDB is unavailable
 *   - Local dev / testing
 *
 * Switch to this via: VECTOR_PROVIDER=hnswlib in .env
 *
 * Env vars:
 *   VECTORSTORE_DIR         Root dir for all vector stores (default: ./vectorstores)
 *   VECTOR_GATE_THRESHOLD   Cosine distance cutoff (default: 0.75)
 */

import { HNSWLib } from "@langchain/community/vectorstores/hnswlib";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { Document } from "@langchain/core/documents";
import { config } from "dotenv";
import fs from "fs";
import path from "path";
config();

const STORE_NAME = "reference_gate";
const DISTANCE_THRESHOLD = Number(process.env.VECTOR_GATE_THRESHOLD) || 0.75;
const VECTORSTORE_DIR = process.env.VECTORSTORE_DIR || path.join(process.cwd(), "vectorstores");
const STORE_PATH = path.join(VECTORSTORE_DIR, STORE_NAME);

export class HNSWLibProvider {
    constructor() {
        this.vectorStore = null;
        this.embedder = new GoogleGenerativeAIEmbeddings({
            model: "gemini-embedding-001",
            apiKey: process.env.GOOGLE_API_KEY,
        });
    }

    async init() {
        if (!fs.existsSync(VECTORSTORE_DIR)) {
            fs.mkdirSync(VECTORSTORE_DIR, { recursive: true });
        }

        if (fs.existsSync(STORE_PATH)) {
            this.vectorStore = await HNSWLib.load(STORE_PATH, this.embedder);
            console.log(`[HNSWLibProvider] Loaded reference index from ${STORE_PATH}`);
        } else {
            // No index yet — will be created on first addReferenceDocument call
            this.vectorStore = null;
            console.warn(
                "[HNSWLibProvider] No reference index found. " +
                "Run the seed script: node processor/seedReferenceIndex.js <path>"
            );
        }
    }

    /**
     * @param {string} text
     * @returns {{ passes: boolean, distance: number|null, reason: string }}
     */
    async isAcademicContent(text) {
        if (!this.vectorStore) {
            return { passes: true, distance: null, reason: "no_references" };
        }

        const sample = text.slice(0, 2000).trim();

        // similaritySearchWithScore returns [doc, score] where score is cosine similarity (0 to 1)
        const results = await this.vectorStore.similaritySearchWithScore(sample, 5);

        if (results.length === 0) {
            return { passes: true, distance: null, reason: "no_results" };
        }

        // HNSWLib returns cosine SIMILARITY (higher = more similar), convert to distance
        const distances = results.map(([, score]) => 1 - score);
        const minDistance = Math.min(...distances);
        const avgDistance = distances.reduce((a, b) => a + b, 0) / distances.length;

        const passes = minDistance <= DISTANCE_THRESHOLD;

        console.log(
            `[HNSWLibProvider] Gate result: passes=${passes}, ` +
            `minDist=${minDistance.toFixed(4)}, threshold=${DISTANCE_THRESHOLD}`
        );

        return {
            passes,
            distance: minDistance,
            avgDistance,
            reason: passes ? "within_threshold" : "too_dissimilar",
        };
    }

    /**
     * @param {string} text
     * @param {object} metadata
     */
    async addReferenceDocument(text, metadata = {}) {
        const chunks = splitIntoChunks(text, 1000, 100);

        if (chunks.length === 0) {
            console.warn(`[HNSWLibProvider] No usable chunks from "${metadata.source}". Skipping.`);
            return;
        }

        const docs = chunks.map(
            (chunk) => new Document({ pageContent: chunk, metadata })
        );

        if (!this.vectorStore) {
            this.vectorStore = await HNSWLib.fromDocuments(docs, this.embedder);
        } else {
            await this.vectorStore.addDocuments(docs);
        }

        await this.vectorStore.save(STORE_PATH);
        console.log(`[HNSWLibProvider] Added ${chunks.length} chunks from "${metadata.source || "unknown"}"`);
    }

    async getCollectionSize() {
        if (!this.vectorStore) return 0;
        return this.vectorStore.index?.getCurrentCount() ?? 0;
    }
}

function splitIntoChunks(text, size = 1000, overlap = 100) {
    const chunks = [];
    let start = 0;
    while (start < text.length) {
        const end = Math.min(start + size, text.length);
        const chunk = text.slice(start, end).trim();
        if (chunk.length > 50) chunks.push(chunk);
        start += size - overlap;
    }
    return chunks;
}
