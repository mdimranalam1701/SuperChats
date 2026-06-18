import mongoose, { Schema, Model } from "mongoose";
import { IStatus } from "../types/index.js";

const statusSchema = new Schema<IStatus>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },
        mediaUrl: {
            type: String,
            required: true,
        },
        mediaType: {
            type: String,
            enum: ["image", "video", "text"],
            required: true,
        },
        caption: {
            type: String,
            default: "",
            maxlength: 500,
        },
        bgColor: {
            type: String,
            default: null,
        },
        viewers: [
            {
                type: Schema.Types.ObjectId,
                ref: "User",
            },
        ],
        expiresAt: {
            type: Date,
            required: true,
            index: { expires: 0 }, // TTL index — auto-delete when expired
        },
    },
    { timestamps: true }
);

// Compound index for efficient queries
statusSchema.index({ userId: 1, createdAt: -1 });
statusSchema.index({ expiresAt: 1 });

export const Status = mongoose.model<IStatus>("Status", statusSchema);
