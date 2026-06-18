import { Request, Response, NextFunction } from "express";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { uploadToCloudinary } from "../services/cloudinary.js";
import { config } from "../config/index.js";
import { sendSuccess } from "../utils/response.js";
import { ValidationError } from "../utils/errors.js";

/* ── Multer setup for receiving uploads ────────────── */
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 100 * 1024 * 1024 }, // 100 MB
});
export const uploadMiddleware = upload.single("file");

const ALLOWED_TYPES: Record<string, string[]> = {
    profile: ["image/jpeg", "image/png", "image/webp"],
    message: [
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/gif",
        "video/mp4",
        "audio/mpeg",
        "audio/ogg",
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "application/vnd.ms-powerpoint",
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "text/plain",
        "text/csv",
        "application/zip",
        "application/x-rar-compressed",
    ],
};

/* ── File size limits (bytes) ──────────────────────── */
const SIZE_LIMITS: Record<string, number> = {
    profile: 5 * 1024 * 1024,       // 5 MB
    "image/jpeg": 10 * 1024 * 1024,  // 10 MB
    "image/png": 10 * 1024 * 1024,
    "image/webp": 10 * 1024 * 1024,
    "image/gif": 15 * 1024 * 1024,   // 15 MB
    "video/mp4": 100 * 1024 * 1024,  // 100 MB
    "audio/mpeg": 25 * 1024 * 1024,  // 25 MB
    "audio/ogg": 25 * 1024 * 1024,
    "application/pdf": 25 * 1024 * 1024,
    "application/msword": 25 * 1024 * 1024,
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": 25 * 1024 * 1024,
    "application/vnd.ms-excel": 25 * 1024 * 1024,
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": 25 * 1024 * 1024,
    "application/vnd.ms-powerpoint": 25 * 1024 * 1024,
    "application/vnd.openxmlformats-officedocument.presentationml.presentation": 25 * 1024 * 1024,
    "text/plain": 10 * 1024 * 1024,
    "text/csv": 10 * 1024 * 1024,
    "application/zip": 50 * 1024 * 1024,
    "application/x-rar-compressed": 50 * 1024 * 1024,
};

export async function getPresignedUrl(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const { type, mimeType, fileSize } = req.query as {
            type?: string;
            mimeType?: string;
            fileSize?: string;
        };

        if (!type || !ALLOWED_TYPES[type]) {
            throw new ValidationError({
                type: `Invalid upload type. Allowed: ${Object.keys(ALLOWED_TYPES).join(", ")}`,
            });
        }

        if (!mimeType) {
            throw new ValidationError({
                mimeType: "mimeType query parameter is required",
            });
        }

        if (!ALLOWED_TYPES[type].includes(mimeType)) {
            throw new ValidationError({
                mimeType: `Invalid MIME type for ${type}. Allowed: ${ALLOWED_TYPES[type].join(", ")}`,
            });
        }

        if (fileSize) {
            const size = parseInt(fileSize, 10);
            const limit = type === "profile"
                ? SIZE_LIMITS.profile
                : SIZE_LIMITS[mimeType] || 10 * 1024 * 1024;

            if (size > limit) {
                throw new ValidationError({
                    fileSize: `File too large. Maximum size for ${mimeType}: ${(limit / (1024 * 1024)).toFixed(0)}MB`,
                });
            }
        }

        const folder = type === "profile" ? "profiles" : "media";
        const timestamp = Math.round(Date.now() / 1000);

        let resourceType: "image" | "video" | "raw" = "raw";
        if (mimeType.startsWith("image/")) resourceType = "image";
        else if (mimeType.startsWith("video/") || mimeType.startsWith("audio/")) resourceType = "video";

        const paramsToSign = {
            timestamp,
            folder: `chat-system/${folder}`,
        };

        const signature = cloudinary.utils.api_sign_request(
            paramsToSign,
            config.cloudinary.apiSecret
        );

        const result = {
            uploadUrl: `https://api.cloudinary.com/v1_1/${config.cloudinary.cloudName}/${resourceType}/upload`,
            timestamp,
            signature,
            apiKey: config.cloudinary.apiKey,
            folder: paramsToSign.folder,
            key: `${folder}/${timestamp}`,
            publicUrl: "",
        };

        sendSuccess(res, result, 200, "Upload params generated");
    } catch (err) {
        next(err);
    }
}

/**
 * Direct file upload endpoint.
 * Receives the file via multipart form and uploads to Cloudinary.
 */
export async function directUpload(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const file = req.file;
        if (!file) {
            throw new ValidationError({ file: "No file provided" });
        }

        const folderParam = (req.params.folder as string) || "media";
        const folder = folderParam === "profiles" ? "profiles" : "media";

        // Validate MIME type
        const allowed = ALLOWED_TYPES[folder === "profiles" ? "profile" : "message"];
        if (!allowed.includes(file.mimetype)) {
            throw new ValidationError({
                mimeType: `Invalid MIME type. Allowed: ${allowed.join(", ")}`,
            });
        }

        // Upload to Cloudinary
        const result = await uploadToCloudinary(
            file.buffer,
            folder,
            file.mimetype,
            file.originalname
        );

        sendSuccess(res, {
            uploadUrl: result.url,
            key: result.publicId,
            publicUrl: result.url,
        }, 200, "File uploaded");
    } catch (err) {
        next(err);
    }
}
