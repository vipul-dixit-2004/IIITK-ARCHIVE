import { getDefaultTopK, loadVectorStore } from "../processor/langchainUtils.js";

export const searchFileController = async (req, res) => {
    const { fileId, query, topK } = req.body || {};

    if (!fileId || typeof fileId !== "string") {
        res.status(400).json({ error: "fileId is required" });
        return;
    }

    if (!query || typeof query !== "string") {
        res.status(400).json({ error: "query is required" });
        return;
    }

    const requestedTopK = Number(topK);
    const effectiveTopK = Number.isFinite(requestedTopK)
        ? Math.max(1, Math.floor(requestedTopK))
        : getDefaultTopK();

    try {
        const vectorStore = await loadVectorStore(fileId);
        const results = await vectorStore.similaritySearchWithScore(
            query,
            effectiveTopK
        );

        res.status(200).json({
            fileId,
            query,
            topK: effectiveTopK,
            results: results.map(([doc, score]) => ({
                score,
                content: doc.pageContent,
                metadata: doc.metadata,
            })),
        });
    } catch (error) {
        res.status(404).json({
            error: "Unable to load embeddings for fileId",
            details: error.message,
        });
    }
};
