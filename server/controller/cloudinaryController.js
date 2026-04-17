import { v2 as cloudinary } from "cloudinary";
import path from "path";

export const uploadToCloudinary = async (filePath) => {
    try {
        const file = path.join(process.cwd(), 'uploads', filePath);
        if (!file) {
            return { status: 404, message: "No file uploaded" };
        }
        const result = await cloudinary.uploader.upload(file);
        return { status: 200, message: "File uploaded successfully", result };
    } catch (error) {
        console.error("Error uploading file to Cloudinary:", error);
        return { status: 500, message: "Internal server error" };
    }

}