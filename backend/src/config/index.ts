import dotenv from "dotenv";
dotenv.config();

function required(key: string, fallback?: string): string {
    const value = process.env[key] ?? fallback;
    if (!value) {
        throw new Error(`Missing required environment variable: ${key}`);
    }
    return value;
}

export const config = {
    nodeEnv: required("NODE_ENV", "development"),
    port: parseInt(required("PORT", "3000"), 10),
    apiPrefix: required("API_PREFIX", "/api/v1"),

    mongo: {
        uri:
            process.env.NODE_ENV === "test"
                ? required("MONGO_URI_TEST", "mongodb://localhost:27017/chat-system-test")
                : required("MONGO_URI", "mongodb://localhost:27017/chat-system"),
    },

    jwt: {
        accessSecret: required("JWT_ACCESS_SECRET", "dev-access-secret"),
        refreshSecret: required("JWT_REFRESH_SECRET", "dev-refresh-secret"),
        accessExpiry: required("JWT_ACCESS_EXPIRY", "15m"),
        refreshExpiry: required("JWT_REFRESH_EXPIRY", "7d"),
    },

    aws: {
        region: process.env.AWS_REGION ?? "us-east-1",
        accessKeyId: process.env.AWS_ACCESS_KEY_ID ?? "",
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? "",
        s3Bucket: process.env.AWS_S3_BUCKET ?? "chat-system-media",
    },

    cloudinary: {
        cloudName: process.env.CLOUDINARY_CLOUD_NAME ?? "",
        apiKey: process.env.CLOUDINARY_API_KEY ?? "",
        apiSecret: process.env.CLOUDINARY_API_SECRET ?? "",
    },

    cors: {
        origin: required("CORS_ORIGIN", "http://localhost:8081"),
    },

    rateLimit: {
        windowMs: parseInt(required("RATE_LIMIT_WINDOW_MS", "900000"), 10),
        max: parseInt(required("RATE_LIMIT_MAX", "100"), 10),
    },
} as const;
