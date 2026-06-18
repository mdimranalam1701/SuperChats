import {
    S3Client,
    PutObjectCommand,
    GetObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { config } from "../config/index.js";
import { v4 as uuid } from "uuid";
import path from "path";
import fs from "fs";

const s3 = new S3Client({
    region: config.aws.region,
    credentials:
        config.aws.accessKeyId && config.aws.secretAccessKey
            ? {
                accessKeyId: config.aws.accessKeyId,
                secretAccessKey: config.aws.secretAccessKey,
            }
            : undefined, // Falls back to IAM role / env chain
});

/** Whether S3 credentials are configured (not placeholder values) */
export function isS3Configured(): boolean {
    return (
        !!config.aws.accessKeyId &&
        !!config.aws.secretAccessKey &&
        config.aws.accessKeyId !== "your-access-key" &&
        config.aws.secretAccessKey !== "your-secret-key"
    );
}

/** Local uploads directory */
const UPLOADS_DIR = path.resolve(process.cwd(), "uploads");

function ensureUploadsDir(subfolder: string): string {
    const dir = path.join(UPLOADS_DIR, subfolder);
    fs.mkdirSync(dir, { recursive: true });
    return dir;
}

interface PresignResult {
    uploadUrl: string;
    key: string;
    publicUrl: string;
}

/**
 * Generates a presigned PUT URL for direct client-side upload.
 * Falls back to a local upload endpoint when S3 is not configured.
 */
export async function generatePresignedUrl(
    folder: string,
    mimeType: string,
    expiresIn = 300 // 5 minutes
): Promise<PresignResult> {
    const ext = mimeType.split("/")[1] ?? "bin";
    const key = `${folder}/${uuid()}.${ext}`;

    /* ── S3 mode ─────────────────────────────────── */
    if (isS3Configured()) {
        const command = new PutObjectCommand({
            Bucket: config.aws.s3Bucket,
            Key: key,
            ContentType: mimeType,
        });

        const uploadUrl = await getSignedUrl(s3, command, { expiresIn });
        const publicUrl = `https://${config.aws.s3Bucket}.s3.${config.aws.region}.amazonaws.com/${key}`;

        return { uploadUrl, key, publicUrl };
    }

    /* ── Local storage fallback ──────────────────── */
    ensureUploadsDir(folder);
    // Return a direct-upload URL — the client will POST the file to this endpoint
    const uploadUrl = `/api/v1/media/upload/${key}`;
    const publicUrl = `/api/v1/media/files/${key}`;

    return { uploadUrl, key, publicUrl };
}

/**
 * Save a file buffer to local storage.
 * Returns the relative key for later retrieval.
 */
export function saveFileLocally(
    folder: string,
    originalName: string,
    mimeType: string,
    buffer: Buffer
): string {
    const ext = mimeType.split("/")[1] || path.extname(originalName).replace(".", "") || "bin";
    const key = `${folder}/${uuid()}.${ext}`;
    const dir = ensureUploadsDir(folder);
    const filePath = path.join(dir, path.basename(key));
    fs.writeFileSync(filePath, buffer);
    return key;
}

/**
 * Generates a presigned GET URL for private file access.
 */
export async function generateGetSignedUrl(
    key: string,
    expiresIn = 3600
): Promise<string> {
    const command = new GetObjectCommand({
        Bucket: config.aws.s3Bucket,
        Key: key,
    });

    return getSignedUrl(s3, command, { expiresIn });
}
