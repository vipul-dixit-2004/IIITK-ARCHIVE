import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";
import * as fs from "fs";

export const processDocuments = async (docs) => {
    const splitter = new RecursiveCharacterTextSplitter({
        chunkSize: 1000,
        chunkOverlap: 200,
    });

    const textChunks = await splitter.splitDocuments(docs);
    console.log(`Split into ${textChunks.length} text chunks`);

    const embeddings = new GoogleGenerativeAIEmbeddings({
        model: "text-embedding-004",
    });

    const vectorStore = await MemoryVectorStore.fromDocuments(
        textChunks,
        embeddings
    );
    console.log("Embeddings created and stored in vector store");
    await vectorStore.addDocuments(textChunks);
    return vectorStore;
};