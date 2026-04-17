/**
 * VectorGate — provider-agnostic interface for academic document similarity gating.
 *
 * Switch providers via env var:
 *   VECTOR_PROVIDER=chroma   (default) — ChromaDB, persistent, multi-instance safe
 *   VECTOR_PROVIDER=hnswlib  — local in-memory/disk HNSWLib, zero extra infra
 *
 * All providers must implement:
 *   init()                                 → Promise<void>
 *   isAcademicContent(text)               → Promise<{ passes, distance, reason }>
 *   addReferenceDocument(text, metadata)  → Promise<void>
 *   getCollectionSize()                   → Promise<number>
 */

import { config } from "dotenv";
config();

const PROVIDER = process.env.VECTOR_PROVIDER || "chroma";

let _gate = null;

/**
 * Returns a singleton instance of the configured vector gate provider.
 * Lazy-initializes on first call.
 */
export const getVectorGate = async () => {
    if (_gate) return _gate;

    if (PROVIDER === "chroma") {
        const { ChromaProvider } = await import("./chromaProvider.js");
        _gate = new ChromaProvider();
    } else if (PROVIDER === "hnswlib") {
        const { HNSWLibProvider } = await import("./hnswlibProvider.js");
        _gate = new HNSWLibProvider();
    } else {
        throw new Error(`[VectorGate] Unknown VECTOR_PROVIDER: "${PROVIDER}". Use "chroma" or "hnswlib".`);
    }

    await _gate.init();
    console.log(`[VectorGate] Using provider: ${PROVIDER}`);
    return _gate;
};

/**
 * Reset the singleton (useful for testing or hot-reloads).
 */
export const resetVectorGate = () => {
    _gate = null;
};
