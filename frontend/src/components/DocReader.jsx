export default function DocReader({ file }) {

    const formatSize = (sizeStr) => {
        // extract number from "120363 byte"
        const bytes = parseInt(sizeStr);

        if (isNaN(bytes)) return sizeStr;

        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    };

    return (
        <div>
            {/* 🔹 Header */}
            <div style={styles.header}>
                <span style={styles.size}>
                    Size: {formatSize(file.size)}
                </span>

                <a
                    href={file.url}
                    download
                    style={styles.downloadBtn}
                >
                    ⬇ Download
                </a>
            </div>

            {/* 🔹 Viewer */}
            <div style={styles.wrapper}>
                {file.mimeType === 'image/png' && (
                    <img src={file.url} alt="document" style={styles.image} />
                )}

                {file.mimeType === 'application/pdf' && (
                    <iframe
                        src={file.url}
                        title="PDF Viewer"
                        style={styles.iframe}
                    />
                )}
            </div>
        </div>
    );
}

const styles = {
    header: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: "10px",
    },
    size: {
        fontSize: "14px",
        color: "#666",
    },
    downloadBtn: {
        textDecoration: "none",
        fontSize: "14px",
        padding: "6px 12px",
        background: "#eee",
        borderRadius: "6px",
        color: "#333",
    },
    wrapper: {
        height: "500px",
        width: "100%",
        overflow: "auto",
        border: "1px solid #eee",
        borderRadius: "10px",
        background: "#fafafa",
    },
    image: {
        width: "100%",
        height: "auto",
        display: "block",
    },
    iframe: {
        width: "100%",
        height: "100%",
        border: "none",
    },
};