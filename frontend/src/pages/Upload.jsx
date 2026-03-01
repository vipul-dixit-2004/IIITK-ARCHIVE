import React, { useState } from "react";
import { api } from "../utils/api";

export default function Upload() {
    const [file, setFile] = useState(null);
    const handleUpload = async () => {
        if (!file) {
            alert('Please select a file to upload');
            return;
        }

        const formData = new FormData();
        formData.append('file', file);

        try {
            const response = await api.post('/file/upload', formData);
            console.log(response);
        } catch (error) {
            console.error('Error uploading file:', error);
        }
    };
    return (
        <div>
            <h1>Upload File</h1>

            <input
                type="file"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                placeholder="Select the file you want to upload"
            />
            <button onClick={() => handleUpload()}>Upload</button>
        </div>
    )
}