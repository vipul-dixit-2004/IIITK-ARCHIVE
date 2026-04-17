import { processDocuments } from "./langchainUtils.js";
import { parseUploadedFile } from "./uploadFileParser.js";
import { isAcademicDocument } from "./isAcademicDocument.js";
import { parse } from "dotenv";

export default async function handleTextFile(req, res) {
    const parsedDocuments = await parseUploadedFile(req.file.filename);
    const combinedText = parsedDocuments.map(d => d.pageContent).join(" ");
    // const isValid = await isAcademicDocument(combinedText);
    // if (!isValid) {
    //     res.status(400).json({ error: 'Only academic documents are allowed' });
    //     return;
    // }
    return { parsedDocuments, combinedText }

    const { chunkCount } = await processDocuments(
        parsedDocuments,
        req.file.filename
    );

}
