import { v2 as cloudinary } from "cloudinary";
import { config } from "../config/index.js";

/* ── Configure Cloudinary ───────────────────────────── */
cloudinary.config({
    cloud_name: config.cloudinary.cloudName,
    api_key: config.cloudinary.apiKey,
    api_secret: config.cloudinary.apiSecret,
    secure: true,
});

export { cloudinary };

/* ── Upload result type ─────────────────────────────── */
export interface UploadResult {
    url: string;
    publicId: string;
    format: string;
    resourceType: string;
}

/**
 * Upload a file buffer to Cloudinary.
 * Supports images, videos, audio, and raw files (documents).
 */
export async function uploadToCloudinary(
    fileBuffer: Buffer,
    folder: string,
    mimeType: string,
    originalName?: string
): Promise<UploadResult> {
    // Determine resource type from MIME
    let resourceType: "image" | "video" | "raw" = "raw";
    if (mimeType.startsWith("image/")) resourceType = "image";
    else if (mimeType.startsWith("video/")) resourceType = "video";
    else if (mimeType.startsWith("audio/")) resourceType = "video"; // Cloudinary treats audio as video

    return new Promise((resolve, reject) => {
        const uploadOptions: any = {
            folder: `chat-system/${folder}`,
            resource_type: resourceType,
            overwrite: true,
        };

        // For raw files (docs, pdfs), keep original filename
        if (resourceType === "raw" && originalName) {
            uploadOptions.public_id = originalName.replace(/\.[^.]+$/, "");
            uploadOptions.format = mimeType.split("/")[1];
        }

        const stream = cloudinary.uploader.upload_stream(
            uploadOptions,
            (error, result) => {
                if (error || !result) {
                    reject(error || new Error("Cloudinary upload failed"));
                    return;
                }
                resolve({
                    url: result.secure_url,
                    publicId: result.public_id,
                    format: result.format,
                    resourceType: result.resource_type,
                });
            }
        );

        stream.end(fileBuffer);
    });
}

/**
 * Generate a signed upload URL for client-side direct uploads.
 * Returns a Cloudinary upload preset URL and signature data.
 */
export function getSignedUploadParams(folder: string, mimeType: string) {
    const timestamp = Math.round(Date.now() / 1000);

    let resourceType: "image" | "video" | "raw" = "raw";
    if (mimeType.startsWith("image/")) resourceType = "image";
    else if (mimeType.startsWith("video/")) resourceType = "video";

    const paramsToSign = {
        timestamp,
        folder: `chat-system/${folder}`,
        resource_type: resourceType,
    };

    const signature = cloudinary.utils.api_sign_request(
        paramsToSign,
        config.cloudinary.apiSecret
    );

    return {
        url: `https://api.cloudinary.com/v1_1/${config.cloudinary.cloudName}/${resourceType}/upload`,
        timestamp,
        signature,
        apiKey: config.cloudinary.apiKey,
        folder: paramsToSign.folder,
        resourceType,
    };
}
