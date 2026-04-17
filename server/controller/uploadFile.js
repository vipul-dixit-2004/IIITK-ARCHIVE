import handleImageFile from "../processor/handleImageFile.js";
import handleTextFile from "../processor/handleTextFile.js";
import { isAcademicDocument } from "../processor/isAcademicDocument.js";
import { processDocuments, processImageDocument } from "../processor/langchainUtils.js";
import { UploadedFile } from "../model/uploadedFilesModel.js";
import { uploadToCloudinary } from "./cloudinaryController.js";

export const uploadFileController = async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'Provide a file' });
    }

    let isAcademic;
    const fileType =
        req.file.mimetype === 'application/pdf'
            ? 'pdf'
            : req.file.mimetype.startsWith('image/')
                ? 'image'
                : 'Unsupported';

    try {
        //for pdf
        if (fileType === 'pdf') {
            const { parsedDocuments, combinedText } = await handleTextFile(req, res);

            isAcademic = await isAcademicDocument(combinedText);

            if (!isAcademic.isAcademic) {
                return res.status(422).json({ message: 'Only academic documents are allowed' });
            }

            await processDocuments(parsedDocuments, req.file.filename);
        }

        // for image
        if (fileType === 'image') {
            let text;

            try {
                text = await handleImageFile(req);
            } catch (err) {
                return res.status(400).json({ message: err.message });
            }

            isAcademic = await isAcademicDocument(text);

            if (!isAcademic.isAcademic) {
                return res.status(422).json({ message: 'Only academic documents are allowed' });
            }

            await processImageDocument(text, req.file.filename);
        }


        // Upload to Cloudinary
        const result = await uploadToCloudinary(req.file.filename);

        if (result.status !== 200) {
            return res.status(result.status).json({ message: "Failed to upload on Cloud" });
        }


        const tags = [
            isAcademic.category,
            isAcademic.branch,
            isAcademic.courseCode,
            isAcademic.examType,
            isAcademic.semester,
            isAcademic.year,
        ]
            .filter(Boolean)
            .map(tag => String(tag).trim().toLowerCase());


        let mappedCategory = "other";
        const rawCategory = (isAcademic.category || "").toUpperCase();

        if (rawCategory === "NOTES") mappedCategory = "notes";
        else if (rawCategory === "EXAM") mappedCategory = "question-paper";
        else if (rawCategory === "RESEARCH" || rawCategory === "TEXTBOOK") mappedCategory = "reference";
        else if (rawCategory === "ASSIGNMENT") mappedCategory = "assignment";
        else if (rawCategory === "SYLLABUS") mappedCategory = "syllabus";


        let yearNumber = parseInt(isAcademic.year);
        if (isNaN(yearNumber)) {
            yearNumber = undefined;
        }


        let semesterValue = (isAcademic.semester || "").toLowerCase();

        if (!["odd", "even"].includes(semesterValue)) {
            semesterValue = "";
        }


        const file = new UploadedFile({
            fileId: req.file.filename,
            originalName: req.file.originalname || req.file.filename,
            storedName: req.file.filename,
            mimeType: req.file.mimetype,
            size: req.file.size,
            url: result.result?.secure_url || "https://iiitk-archive.vercel.app/content404",
            metadata: {
                title: isAcademic.title || req.file.originalname || "Untitled Document",
                description: isAcademic.description,
                category: mappedCategory,
                branch: isAcademic.branch,
                courseCode: isAcademic.courseCode,
                year: yearNumber,
                semester: semesterValue,
                tags: tags
            }
        });

        await file.save();

        return res.status(201).json({
            message: 'File uploaded successfully',
        });

    } catch (error) {
        console.error("Error uploading file:", error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};