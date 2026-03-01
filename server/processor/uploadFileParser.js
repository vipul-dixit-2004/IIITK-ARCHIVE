import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf"
import { uploadDir } from "../middleware/uploadMiddleware.js";
import path from 'path';

export const parseUploadedFile = async (filePath) => {
    try {
        const loader = new PDFLoader(path.join(uploadDir, filePath));
        const documents = await loader.load();
        return documents;
    } catch (error) {
        console.error("Error parsing file:", error);
        throw error;
    }
}