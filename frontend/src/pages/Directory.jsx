import { useEffect, useState } from "react";
import { api } from "../utils/api";
import { Link } from "react-router-dom";

export default function Directory() {
    const [content, setContent] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState([]);

    // 🔹 Fetch all files initially
    useEffect(() => {
        const fetchContent = async () => {
            const response = await api.get('/file');
            setContent(response.data);
        };
        fetchContent();
    }, []);

    // 🔹 Debounced Search
    useEffect(() => {
        if (!searchQuery) {
            setSearchResults([]);
            return;
        }

        const delayDebounce = setTimeout(async () => {
            try {
                const res = await api.get(`/file/fileSearch?query=${searchQuery}`);
                setSearchResults(res.data);
            } catch (err) {
                console.error("Search error:", err);
            }
        }, 400); // debounce delay

        return () => clearTimeout(delayDebounce);
    }, [searchQuery]);

    return (
        <div style={styles.page}>
            {/* 🔹 Header */}
            <div style={styles.header}>
                <div style={styles.headerTop}>
                    <h1 style={styles.heading}>IIITK-ARCHIVE</h1>

                    <div>
                        <button
                            style={styles.searchBtn}
                            onClick={() => setShowModal(true)}
                        >
                            [ Search ]
                        </button>

                        <Link to="/upload" style={styles.uploadLink}>
                            [ Upload ]
                        </Link>
                    </div>
                </div>

                <p style={styles.sub}>Simple Document Repository</p>
            </div>

            {/* 🔹 List */}
            <ul style={styles.list}>
                {content.map((item) => (
                    <li key={item.fileId} style={styles.listItem}>
                        <a href={`/document/${item._id}`} style={styles.link}>
                            {item.metadata.title}
                        </a>
                    </li>
                ))}
            </ul>

            {/* 🔹 Modal */}
            {showModal && (
                <div style={styles.modalOverlay} onClick={() => setShowModal(false)}>
                    <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
                        <div style={styles.modalHeader}>
                            <span>Search Documents</span>
                            <button onClick={() => setShowModal(false)}>X</button>
                        </div>

                        <input
                            type="text"
                            placeholder="Type to search..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            style={styles.input}
                        />

                        <ul style={styles.list}>
                            {searchResults.map((item) => (
                                <li key={item._id} style={styles.listItem}>
                                    <a
                                        href={`/document/${item._id}`}
                                        style={styles.link}
                                    >
                                        {item.metadata.title}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            )}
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
        fontSize: "24px",
        fontWeight: "bold",
    },
    uploadLink: {
        fontSize: "14px",
        textDecoration: "underline",
        color: "#0000ee", // classic link blue
    },
    sub: {
        margin: 0,
        fontSize: "12px",
        color: "#555",
    },
    list: {
        listStyleType: "square",
        paddingLeft: "20px",
    },
    listItem: {
        marginBottom: "8px",
    },
    link: {
        textDecoration: "underline",
        color: "#0000ee",
        fontSize: "14px",
    },
    searchBtn: {
        marginRight: "10px",
        fontSize: "14px",
        cursor: "pointer",
        background: "none",
        border: "none",
        textDecoration: "underline",
        color: "#0000ee",
    },

    modalOverlay: {
        position: "fixed",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        background: "rgba(0,0,0,0.3)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
    },

    modal: {
        background: "#fff",
        padding: "20px",
        width: "400px",
        border: "1px solid #ccc",
    },

    modalHeader: {
        display: "flex",
        justifyContent: "space-between",
        marginBottom: "10px",
        fontWeight: "bold",
    },

    input: {
        width: "100%",
        padding: "8px",
        marginBottom: "10px",
        border: "1px solid #ccc",
    },
};