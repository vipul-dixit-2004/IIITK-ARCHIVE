import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../utils/api";
import DocReader from "../components/DocReader";

export default function Document() {
    const [file, setFile] = useState(null);
    const { objId } = useParams();

    useEffect(() => {
        const fetchFile = async () => {
            try {
                const response = await api.get(`/file/${objId}`);
                setFile(response.data);
                console.log("Fetched file:", response.data);
            } catch (err) {
                console.error("Error fetching file:", err);
            }
        };
        fetchFile();
    }, [objId]);

    return (
        <div style={styles.page}>
            <div style={styles.container}>
                <Link to="/" style={styles.backButton}>[Back]</Link>

                {file ? (
                    <>
                        <h1 style={styles.title}>{file.metadata.title}</h1>

                        <div style={styles.metaGrid}>
                            <div style={styles.metaItem}>
                                <span style={styles.label}>Uploaded By</span>
                                <span>{file.uploadedBy?.name || file.uploadedBy || "ADMIN"}</span>
                            </div>
                            <div style={styles.metaItem}>
                                <span style={styles.label}>Category</span>
                                <span>{file.metadata.category}</span>
                            </div>
                            <div style={styles.metaItem}>
                                <span style={styles.label}>Branch</span>
                                <span>{file.metadata.branch}</span>
                            </div>
                            <div style={styles.metaItem}>
                                <span style={styles.label}>Course Code</span>
                                <span>{file.metadata.courseCode}</span>
                            </div>
                            <div style={styles.metaItem}>
                                <span style={styles.label}>Year</span>
                                <span>{file.metadata.year}</span>
                            </div>
                            <div style={styles.metaItem}>
                                <span style={styles.label}>Semester</span>
                                <span>{file.metadata.semester}</span>
                            </div>
                        </div>

                        <div style={styles.reader}>
                            <DocReader file={file} />
                        </div>
                    </>
                ) : (
                    <p style={styles.loading}>Loading document...</p>
                )}
            </div>
        </div>
    );
}

const styles = {
    page: {
        minHeight: "100vh",
        backgroundColor: "#f5f5f5",
        display: "flex",
        justifyContent: "center",
        alignItems: "flex-start",
        padding: "40px 20px",
        fontFamily: "Arial, sans-serif",
    },
    container: {
        width: "100%",
        maxWidth: "900px",
        background: "#ffffff",
        padding: "24px",
        borderRadius: "12px",
        boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
    },
    backButton: {
        textDecoration: "underline",
        color: "#0000ee",
        fontSize: "14px",
        marginBottom: "10px",
        display: "inline-block",

    },
    title: {
        fontSize: "28px",
        fontWeight: "600",
        marginBottom: "20px",
        color: "#222",
    },
    metaGrid: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
        gap: "12px",
        marginBottom: "20px",
    },
    metaItem: {
        background: "#fafafa",
        padding: "10px",
        borderRadius: "8px",
        display: "flex",
        flexDirection: "column",
        fontSize: "14px",
    },
    label: {
        fontSize: "12px",
        color: "#888",
        marginBottom: "4px",
    },
    reader: {
        marginTop: "20px",
        borderTop: "1px solid #eee",
        paddingTop: "20px",
    },
    loading: {
        textAlign: "center",
        color: "#777",
    },
};