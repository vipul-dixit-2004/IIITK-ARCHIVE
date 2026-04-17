import { UploadedFile } from "../model/uploadedFilesModel.js";

export const getFiles = async (req, res) => {
    try {
        const files = await UploadedFile.find();
        res.status(200).json(files);
    } catch (error) {
        console.error("Error fetching files:", error);
        res.status(500).json({ error: 'Internal server error' });
    }
}

export const getFile = async (req, res) => {
    try {
        const file = await UploadedFile.findOne({ _id: req.params.objId });
        res.status(200).json(file);
    } catch (error) {
        console.error("Error fetching file:", error);
        res.status(500).json({ error: 'Internal server error' });
    }
}


export const fileSearch = async (req, res) => {
    try {
        const { query } = req.query;
        const files = await UploadedFile.find({
            $or: [
                { "metadata.title": { $regex: query, $options: 'i' } },
                { "metadata.category": { $regex: query, $options: 'i' } },
                { "metadata.branch": { $regex: query, $options: 'i' } },
                { "metadata.courseCode": { $regex: query, $options: 'i' } },
                { "metadata.semester": { $regex: query, $options: 'i' } },
            ]
        });
        res.status(200).json(files);
    } catch (error) {
        console.error("Error searching files:", error);
        res.status(500).json({ error: 'Internal server error' });
    }
}
