import mongoose from "mongoose";

// ─── Constants ───────────────────────────────────────────────────────────────
const ALLOWED_MIME_TYPES = [
    "application/pdf",
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/tiff",
];

const CATEGORIES = [
    "notes",
    "assignment",
    "question-paper",
    "answer-key",
    "syllabus",
    "lab-manual",
    "reference",
    "other",
];

const STATUSES = ["pending", "processing", "ready", "failed", "archived"];

// ─── Sub-schemas ─────────────────────────────────────────────────────────────
const metadataSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            trim: true,
            maxlength: [256, "Title cannot exceed 256 characters"],
        },
        description: {
            type: String,
            trim: true,
            maxlength: [1024, "Description cannot exceed 1024 characters"],
        },
        author: {
            type: String,
            trim: true,
            maxlength: [128, "Author name cannot exceed 128 characters"],
        },
        year: {
            type: Number,
            min: [1900, "Year must be 1900 or later"],
            max: [2100, "Year cannot exceed 2100"],
            validate: {
                validator: Number.isInteger,
                message: "Year must be an integer",
            },
        },
        semester: {
            type: String,
        },
        courseCode: {
            type: String,
            trim: true,
            uppercase: true,
            match: [
                /^[A-Z]{2,5}\d{3,5}$/,
                "Course code must follow the pattern like CS101, ECE2001",
            ],
        },
        branch: {
            type: String,
            trim: true,
            maxlength: [64, "Branch cannot exceed 64 characters"],
        },
        category: {
            type: String,
            enum: {
                values: CATEGORIES,
                message: "Category must be one of: " + CATEGORIES.join(", "),
            },
            default: "other",
        },
        tags: {
            type: [String],
            default: [],
            validate: {
                validator: (v) => v.length <= 20,
                message: "Cannot have more than 20 tags",
            },
        },
    },
    { _id: false }
);

// ─── Main Schema ─────────────────────────────────────────────────────────────
const uploadedFileSchema = new mongoose.Schema(
    {
        fileId: {
            type: String,
            required: [true, "fileId is required"],
            unique: true,
            immutable: true,
            index: true,
        },
        originalName: {
            type: String,
            required: [true, "Original filename is required"],
            trim: true,
            maxlength: [512, "Filename cannot exceed 512 characters"],
        },
        storedName: {
            type: String,
            required: [true, "Stored filename is required"],
            trim: true,
        },
        mimeType: {
            type: String,
            required: [true, "MIME type is required"],
            enum: {
                values: ALLOWED_MIME_TYPES,
                message:
                    "Unsupported file type. Allowed: " +
                    ALLOWED_MIME_TYPES.join(", "),
            },
        },
        size: {
            type: Number,
            required: [true, "File size is required"],
            min: [1, "File size must be greater than 0"],
            max: [50 * 1024 * 1024, "File size cannot exceed 50 MB"],
        },
        metadata: {
            type: metadataSchema,
            default: () => ({}),
        },
        thumbnailUrl: {
            type: String,
            trim: true,
            validate: {
                validator: (v) =>
                    !v ||
                    /^https?:\/\/.+/.test(v),
                message: "Thumbnail URL must be a valid HTTP(S) URL",
            },
        },
        url: {
            type: String,
            required: [true, "File URL is required"],
            trim: true,
            validate: {
                validator: (v) =>
                    /^https?:\/\/.+/.test(v),
                message: "URL must be a valid HTTP(S) URL",
            },
        },
        status: {
            type: String,
            enum: {
                values: STATUSES,
                message: "Status must be one of: " + STATUSES.join(", "),
            },
            default: "pending",
            index: true,
        },
        uploadedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
            index: true,
        },
        downloadCount: {
            type: Number,
            default: 0,
            min: 0,
        },
        isDeleted: {
            type: Boolean,
            default: false,
            index: true,
        },
        deletedAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
        toJSON: { virtuals: true },
        toObject: { virtuals: true },
    }
);

// ─── Indexes ─────────────────────────────────────────────────────────────────
// Compound indexes for common query patterns
uploadedFileSchema.index({ "metadata.courseCode": 1, "metadata.year": -1 });
uploadedFileSchema.index({ "metadata.branch": 1, "metadata.category": 1 });
uploadedFileSchema.index({ createdAt: -1 });
uploadedFileSchema.index(
    { originalName: "text", "metadata.title": "text", "metadata.tags": "text" },
    { name: "text_search_index" }
);


// ─── Export ──────────────────────────────────────────────────────────────────
export const UploadedFile = mongoose.model("UploadedFile", uploadedFileSchema);

// Re-export constants for use in controllers/validation
export { ALLOWED_MIME_TYPES, CATEGORIES, STATUSES };