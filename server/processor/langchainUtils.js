import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { TaskType } from "@google/generative-ai";
import { HNSWLib } from "@langchain/community/vectorstores/hnswlib";
import fs from "fs";
import path from "path";
import { config } from "dotenv";
config();

const vectorStoreBasePath =
    process.env.VECTORSTORE_DIR || path.join(process.cwd(), "vectorstores");
const defaultTopK = Number(process.env.VECTORSTORE_TOP_K) || 4;

export const getDefaultTopK = () => defaultTopK;
export const ensureVectorStoreDirectory = () => ensureVectorStoreDir();

const ensureVectorStoreDir = () => {
    if (!fs.existsSync(vectorStoreBasePath)) {
        fs.mkdirSync(vectorStoreBasePath, { recursive: true });
    }
};

const normalizeFileId = (fileId) => path.basename(fileId);

const getVectorStorePath = (fileId) =>
    path.join(vectorStoreBasePath, normalizeFileId(fileId));

const createEmbeddings = (isQuery = false) =>
    new GoogleGenerativeAIEmbeddings({
        model: "gemini-embedding-001",
        apiKey: process.env.GOOGLE_API_KEY,
    });

export const processDocuments = async (docs, fileId) => {
    if (!fileId) {
        throw new Error("fileId is required to persist embeddings");
    }

    const splitter = new RecursiveCharacterTextSplitter({
        chunkSize: 1000,
        chunkOverlap: 200,
    });

    const textChunks = await splitter.splitDocuments(docs);
    console.log(`Split into ${textChunks.length} text chunks`);

    const embeddings = createEmbeddings(false);

    ensureVectorStoreDir();
    // const vectors = await embeddings.embedDocuments(
    //     textChunks.map(doc => doc.pageContent)
    // );

    // console.log("Docs:", textChunks.length);
    // console.log("Embeddings:", vectors.length);
    // console.log(vectors)
    // console.log("Vector dimension:", vectors[0]?.length);

    const vectorStore = await HNSWLib.fromDocuments(textChunks, embeddings);
    const storePath = getVectorStorePath(fileId);
    await vectorStore.save(storePath);
    console.log("Embeddings created and persisted", { storePath });

    return { vectorStore, storePath, chunkCount: textChunks.length };
};

export const loadVectorStore = async (fileId) => {
    if (!fileId) {
        throw new Error("fileId is required to load embeddings");
    }

    ensureVectorStoreDir();
    const storePath = getVectorStorePath(fileId);

    if (!fs.existsSync(storePath)) {
        throw new Error("Vector store not found for fileId");
    }

    const embeddings = createEmbeddings(true);
    return HNSWLib.load(storePath, embeddings);
};



export const processImageDocument = async (text, fileId) => {

    const splitter = new RecursiveCharacterTextSplitter({
        chunkSize: 1000,
        chunkOverlap: 200,
    });

    // Use createDocuments instead of splitDocuments
    const textChunks = await splitter.createDocuments([text]);

    const embeddings = createEmbeddings(false);
    ensureVectorStoreDir();

    const vectorStore = await HNSWLib.fromDocuments(textChunks, embeddings);
    const storePath = getVectorStorePath(fileId);
    await vectorStore.save(storePath);

    return { vectorStore, storePath, chunkCount: textChunks.length };
};