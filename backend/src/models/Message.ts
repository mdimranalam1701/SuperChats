import mongoose, { Schema, Model } from "mongoose";
import { IMessage } from "../types/index.js";

/* ── Sub-schemas ────────────────────────────────────── */

const reactionSchema = new Schema(
    {
        userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
        emoji: { type: String, required: true, maxlength: 8 },
    },
    { _id: false }
);

const replyToSchema = new Schema(
    {
        messageId: { type: Schema.Types.ObjectId, ref: "Message" },
        body: { type: String, default: "" },
        senderName: { type: String, default: "" },
        messageType: {
            type: String,
            enum: ["text", "image", "video", "audio", "file"],
            default: "text",
        },
    },
    { _id: false }
);

/* ── Main Schema ────────────────────────────────────── */

const messageSchema = new Schema<IMessage>(
    {
        conversationId: {
            type: Schema.Types.ObjectId,
            ref: "Conversation",
            required: true,
            index: true,
        },
        senderId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        messageType: {
            type: String,
            enum: ["text", "image", "video", "audio", "file"],
            default: "text",
        },
        body: {
            type: String,
            default: "",
            maxlength: 5000,
        },
        mediaUrl: {
            type: String,
            default: null,
        },
        mediaMimeType: {
            type: String,
            default: null,
        },
        mediaThumbnail: {
            type: String,
            default: null,
        },
        status: {
            type: String,
            enum: ["sent", "delivered", "read"],
            default: "sent",
        },
        readBy: [
            {
                type: Schema.Types.ObjectId,
                ref: "User",
            },
        ],
        /* ── Reactions ──────────────────────────────── */
        reactions: {
            type: [reactionSchema],
            default: [],
        },
        /* ── Reply / Quote ──────────────────────────── */
        replyTo: {
            type: replyToSchema,
            default: null,
        },
        /* ── Thread ─────────────────────────────────── */
        threadId: {
            type: Schema.Types.ObjectId,
            ref: "Message",
            default: null,
            index: true,
        },
        threadCount: {
            type: Number,
            default: 0,
        },
        /* ── Disappearing Messages ──────────────────── */
        expiresAt: {
            type: Date,
            default: null,
            index: { expireAfterSeconds: 0 },
        },
        /* ── E2EE ──────────────────────────────────── */
        isEncrypted: {
            type: Boolean,
            default: false,
        },
    },
    {
        timestamps: true,
        toJSON: {
            transform(_doc, ret) {
                delete ret.__v;
                return ret;
            },
        },
    }
);

/* ── Compound indexes ─────────────────────────────── */
messageSchema.index({ conversationId: 1, createdAt: -1 });
messageSchema.index({ conversationId: 1, status: 1 });
messageSchema.index({ threadId: 1, createdAt: 1 });
messageSchema.index({ "reactions.userId": 1 });

export const Message: Model<IMessage> = mongoose.model(
    "Message",
    messageSchema
);
