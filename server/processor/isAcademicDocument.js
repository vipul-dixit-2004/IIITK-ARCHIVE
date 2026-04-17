/**
 * isAcademicDocument.js
 *
 * Two-stage academic document validator:
 *
 *   Stage 1 — Vector Gate (fast, free)
 *     Embeds the text sample and checks cosine distance against the
 *     reference collection (seeded IIIT books/papers). If the doc is
 *     clearly dissimilar, reject immediately — no LLM call made.
 *
 *   Stage 2 — LLM Classification (only if Stage 1 passes)
 *     Calls Gemini to extract rich metadata: category, branch,
 *     course code, semester, exam type, etc.
 *
 * Env vars:
 *   VECTOR_PROVIDER         chroma (default) | hnswlib
 *   VECTOR_GATE_THRESHOLD   cosine distance cutoff (default: 0.75)
 *   SKIP_VECTOR_GATE        set to "true" to bypass Stage 1 (e.g. during seeding)
 */

import { config } from "dotenv";
config();

import { GoogleGenerativeAI } from "@google/generative-ai";
import { getVectorGate } from "./vectorGate/index.js";

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
const SKIP_GATE = process.env.SKIP_VECTOR_GATE === "true";

export const isAcademicDocument = async (textSample) => {

    // ── Stage 1: Vector Gate ──────────────────────────────────────────────────
    if (!SKIP_GATE) {
        try {
            const gate = await getVectorGate();
            const gateResult = await gate.isAcademicContent(textSample);

            if (!gateResult.passes && gateResult.reason !== "no_references") {
                console.log(
                    `[isAcademicDocument] Rejected by vector gate. ` +
                    `distance=${gateResult.distance?.toFixed(4)}, reason=${gateResult.reason}`
                );
                return {
                    isAcademic: false,
                    category: "NONE",
                    confidence: 0,
                    _gate: {
                        rejectedBy: "vector_gate",
                        distance: gateResult.distance,
                        reason: gateResult.reason,
                    },
                };
            }

            console.log(
                `[isAcademicDocument] Vector gate passed. ` +
                `distance=${gateResult.distance?.toFixed(4) ?? "N/A"}, reason=${gateResult.reason}`
            );
        } catch (gateErr) {
            // If ChromaDB is unreachable, log and fall through to LLM
            // Don't block uploads because the vector service is down
            console.warn(
                `[isAcademicDocument] Vector gate unavailable (${gateErr.message}). ` +
                `Falling back to LLM-only validation.`
            );
        }
    }

    // ── Stage 2: LLM Classification ───────────────────────────────────────────
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const prompt = `
        Classify the following text.

        Return ONLY valid JSON in this exact format:
            {
            "isAcademic": true or false,
            "category": "RESEARCH | NOTES | RESUME | EXAM | TEXTBOOK | NONE",
            "examType": "MIDTERM | FINAL",
            "confidence": number between 0 and 1 floating point,
            "branch": "ECE | CSE | AI",
            "courseCode": string (e.g. CSTxxx | ECTxxx)(if applicable),
            "year": number (e.g. 2023)(if applicable),
            "semester": "even | odd"(if applicable),
            "title": "name of the related document",
            "description": "small 200 character description"
            }

        Where:
        - If isAcademic is false, category must be "NONE" and confidence should be close to 0.
        - If isAcademic is true, categorize into one of RESEARCH, NOTES, EXAM, TEXTBOOK based on content.
          Confidence should reflect certainty (0 = unsure, 1 = very sure).
          Also provide branch: ECE, CSE, or AI.
        - If category is EXAM, include examType (MIDTERM | FINAL) and year.

        Rules:
        - Academic includes: research papers, notes, textbooks, exam papers
        - If not academic → category must be "NONE"
        - Confidence should reflect certainty (0 = unsure, 1 = very sure)

        Text:
        ${textSample}
    `;

    const result = await model.generateContent(prompt);
    const response = result.response.text();
    const parsed = safeParse(response);

    console.log("[isAcademicDocument] LLM classification:", parsed);
    return parsed;
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function safeParse(output) {
    try {
        const jsonStart = output.indexOf("{");
        const jsonEnd = output.lastIndexOf("}");
        const cleanJson = output.slice(jsonStart, jsonEnd + 1);
        const parsed = JSON.parse(cleanJson);

        if (typeof parsed.isAcademic !== "boolean") throw new Error("Missing isAcademic");
        if (typeof parsed.confidence !== "number") throw new Error("Missing confidence");

        return parsed;
    } catch (err) {
        console.error("[isAcademicDocument] Failed to parse LLM response:", err.message);
        return {
            isAcademic: false,
            category: "NONE",
            confidence: 0,
        };
    }
}
