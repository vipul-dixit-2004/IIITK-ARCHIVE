/**
 * ChromaProvider
 *
 * Uses ChromaDB (running as a separate service) as the vector store backend.
 * - Persistent: embeddings survive restarts
 * - Multi-instance safe: all Node processes query the same ChromaDB service
 * - Update references without touching Node (add via HTTP or seed script)
 *
 * Env vars:
 *   CHROMA_URL              ChromaDB server URL   (default: http://localhost:8000)
 *   VECTOR_GATE_THRESHOLD   Cosine distance cutoff (default: 0.75)
 *                           0 = identical, 1 = orthogonal, 2 = opposite
 *                           Docs with min distance > threshold are rejected.
 */

import { ChromaClient } from "chromadb";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { config } from "dotenv";
config();

const COLLECTION_NAME = "iiit_reference_docs";
const CHROMA_URL = process.env.CHROMA_URL || "http://localhost:8000";
const DISTANCE_THRESHOLD = Number(process.env.VECTOR_GATE_THRESHOLD) || 0.75;

export class ChromaProvider {
    constructor() {
        this.client = null;
        this.collection = null;
        this.embedder = new GoogleGenerativeAIEmbeddings({
            model: "gemini-embedding-001",
            apiKey: process.env.GOOGLE_API_KEY,
        });
    }

    async init() {
        this.client = new ChromaClient({ path: CHROMA_URL });

        // getOrCreateCollection — safe to call on every startup
        this.collection = await this.client.getOrCreateCollection({
            name: COLLECTION_NAME,
            metadata: { "hnsw:space": "cosine" }, // cosine distance
        });

        const size = await this.collection.count();
        console.log(
            `[ChromaProvider] Connected to ${CHROMA_URL}. ` +
            `Collection "${COLLECTION_NAME}" has ${size} reference chunks.`
        );
    }

    /**
     * Check if a text sample is similar enough to known academic reference docs.
     *
     * @param {string} text - Raw text sample from the uploaded document
     * @returns {{ passes: boolean, distance: number|null, reason: string }}
     */
    async isAcademicContent(text) {
        const count = await this.collection.count();

        if (count === 0) {
            console.warn(
                "[ChromaProvider] Reference collection is empty. " +
                "Run the seed script first: node processor/seedReferenceIndex.js <path>"
            );
            // Fail open — let the LLM decide when no references are seeded yet
            return { passes: true, distance: null, reason: "no_references" };
        }

        // Only embed the first 2000 chars — enough signal, cheaper API call
        const sample = text.slice(0, 2000).trim();
        const [embedding] = await this.embedder.embedDocuments([sample]);

        const results = await this.collection.query({
            queryEmbeddings: [embedding],
            nResults: Math.min(5, count),
        });

        const distances = results.distances[0];
        const minDistance = Math.min(...distances);
        const avgDistance = distances.reduce((a, b) => a + b, 0) / distances.length;

        const passes = minDistance <= DISTANCE_THRESHOLD;

        console.log(
            `[ChromaProvider] Gate result: passes=${passes}, ` +
            `minDist=${minDistance.toFixed(4)}, avgDist=${avgDistance.toFixed(4)}, ` +
            `threshold=${DISTANCE_THRESHOLD}`
        );

        return {
            passes,
            distance: minDistance,
            avgDistance,
            reason: passes ? "within_threshold" : "too_dissimilar",
        };
    }

    /**
     * Add a reference document to the collection (used by the seed script).
     *
     * @param {string} text     - Full text content of the reference document
     * @param {object} metadata - e.g. { source: "DBMS_Textbook.pdf", type: "TEXTBOOK" }
     */
    async addReferenceDocument(text, metadata = {}) {
        const chunks = splitIntoChunks(text, 1000, 100);

        if (chunks.length === 0) {
            console.warn(`[ChromaProvider] No usable chunks from "${metadata.source}". Skipping.`);
            return;
        }

        const embeddings = await this.embedder.embedDocuments(chunks);
        const timestamp = Date.now();
        const safeSource = (metadata.source || "doc").replace(/[^a-zA-Z0-9_-]/g, "_");
        const ids = chunks.map((_, i) => `${safeSource}_chunk_${i}_${timestamp}`);

        await this.collection.add({
            ids,
            embeddings,
            documents: chunks,
            metadatas: chunks.map(() => ({ ...metadata })),
        });

        console.log(
            `[ChromaProvider] Added ${chunks.length} chunks from "${metadata.source || "unknown"}". ` +
            `Collection now has ${await this.collection.count()} total chunks.`
        );
    }

    /**
     * Total number of reference chunks currently stored.
     */
    async getCollectionSize() {
        return this.collection.count();
    }

    /**
     * Delete all reference documents (use carefully — requires re-seeding).
     */
    async clearCollection() {
        await this.client.deleteCollection({ name: COLLECTION_NAME });
        this.collection = await this.client.getOrCreateCollection({
            name: COLLECTION_NAME,
            metadata: { "hnsw:space": "cosine" },
        });
        console.log("[ChromaProvider] Collection cleared.");
    }
}

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Split text into overlapping chunks.
 * @param {string} text
 * @param {number} size    - Characters per chunk
 * @param {number} overlap - Overlap between chunks
 */
function splitIntoChunks(text, size = 1000, overlap = 100) {
    const chunks = [];
    let start = 0;

    while (start < text.length) {
        const end = Math.min(start + size, text.length);
        const chunk = text.slice(start, end).trim();
        if (chunk.length > 50) chunks.push(chunk); // skip tiny fragments
        start += size - overlap;
    }

    return chunks;
}
