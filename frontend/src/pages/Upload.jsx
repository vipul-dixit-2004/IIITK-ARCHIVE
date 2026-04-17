import React, { useState } from "react";
import { api } from "../utils/api";
import { Link } from "react-router-dom";

export default function Upload() {
    const [file, setFile] = useState(null);
    const [message, setMessage] = useState("");
    const [progress, setProgress] = useState(0);

    const handleUpload = async () => {
        if (!file) {
            setMessage("Please select a file to upload");
            return;
        }

        const formData = new FormData();
        formData.append("file", file);

        setProgress(0);
        setMessage("Uploading...");

        try {
            await api.post("/file/upload", formData, {
                headers: {
                    "Content-Type": "multipart/form-data",
                },
                onUploadProgress: (progressEvent) => {
                    const percent = Math.round(
                        (progressEvent.loaded * 100) / progressEvent.total
                    );
                    setProgress(percent);
                },
            });

            setMessage("Upload successful");
            setFile(null);
            setProgress(100);
        } catch (error) {
            // console.error("Error uploading file:", error);
            if (error.response?.status === 422) { console.error("Validation error:") }
            setMessage(error.response?.data?.message || error.response?.data?.error || "Upload failed");
            setProgress(0);
        }
    };

    return (
        <div style={styles.page}>
            {/* Header */}
            <div style={styles.header}>
                <div style={styles.headerTop}>
                    <h1 style={styles.heading}>UPLOAD FILE</h1>

                    <Link to="/" style={styles.link}>
                        [ Back ]
                    </Link>
                </div>
                <p style={styles.sub}>Add a document to IIITK-ARCHIVE</p>
            </div>

            {/* Upload Box */}
            <div style={styles.box}>
                <p style={styles.path}>C:\archive\uploads\</p>

                <input
                    type="file"
                    onChange={(e) => {
                        setMessage("");
                        setProgress(0);
                        setFile(e.target.files?.[0] || null);
                    }}
                    style={styles.input}
                />

                {file && (
                    <p style={styles.fileName}>
                        Selected: {file.name}
                    </p>
                )}

                {/* ✅ Progress Bar */}
                {progress > 0 && (
                    <div style={styles.progressContainer}>
                        <div
                            style={{
                                ...styles.progressBar,
                                width: `${progress}%`,
                            }}
                        />
                        <p style={styles.progressText}>{progress}%</p>
                    </div>
                )}

                <button style={styles.button} onClick={handleUpload}>
                    Upload File
                </button>

                {message && (
                    <p style={styles.message}>{message}</p>
                )}
            </div>
        </div>
    );
}

const styles = {
    page: {
        fontFamily: "Times New Roman, serif",
        backgroundColor: "#f0f0f0",
        minHeight: "100vh",
        padding: "20px",
    },
    header: {
        background: "#e0e0e0",
        padding: "10px 15px",
        border: "1px solid #ccc",
        marginBottom: "20px",
    },
    headerTop: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
    },
    heading: {
        margin: 0,
        fontSize: "22px",
        fontWeight: "bold",
    },
    link: {
        textDecoration: "underline",
        color: "#0000ee",
        fontSize: "14px",
    },
    sub: {
        margin: 0,
        fontSize: "12px",
        color: "#555",
    },
    box: {
        background: "#ffffff",
        border: "1px solid #ccc",
        padding: "15px",
        maxWidth: "400px",
    },
    path: {
        fontSize: "13px",
        color: "#555",
        marginBottom: "10px",
    },
    input: {
        marginBottom: "10px",
        fontSize: "14px",
    },
    fileName: {
        fontSize: "12px",
        marginBottom: "10px",
    },

    /* ✅ Progress Bar Styles */
    progressContainer: {
        width: "100%",
        border: "1px solid #999",
        marginBottom: "10px",
        background: "#e6e6e6",
        position: "relative",
    },
    progressBar: {
        height: "10px",
        background: "#666",
    },
    progressText: {
        fontSize: "11px",
        textAlign: "right",
        margin: "2px 4px",
    },

    button: {
        width: "100%",
        padding: "6px",
        backgroundColor: "#e6e6e6",
        border: "1px solid #999",
        cursor: "pointer",
        fontFamily: "inherit",
    },
    message: {
        marginTop: "10px",
        fontSize: "13px",
    },
};