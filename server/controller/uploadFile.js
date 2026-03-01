
import { processDocuments } from "../processor/langchainUtils.js";
import { parseUploadedFile } from "../processor/uploadFileParser.js";
import { isAcademicDocument } from "../processor/verifyDoc.js";

export const uploadFileController = async (req, res) => {
    if (!req.file) {
        res.status(400).json({ error: 'Provide a file' });
        return;
    }

    const parsedDocuments = await parseUploadedFile(req.file.filename);
    const combinedText = parsedDocuments.map(d => d.pageContent).join(" ");
    const isValid = await isAcademicDocument(combinedText);
    if (!isValid) {
        res.status(400).json({ error: 'Only academic documents are allowed' });
        return;
    }

    const vectorStore = await processDocuments(parsedDocuments);


    res.status(201).json({
        message: 'File uploaded successfully',
        file: {
            originalName: req.file.originalname,
            storedName: req.file.filename,
            mimeType: req.file.mimetype,
            size: req.file.size,
            metadata: parsedDocuments[0].metadata
        }
    });


}