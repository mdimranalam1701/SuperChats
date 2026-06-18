import mongoose, { Schema, Model } from "mongoose";
import { IConversation } from "../types/index.js";

const lastMessageSchema = new Schema(
    {
        text: { type: String, default: "" },
        senderId: { type: Schema.Types.ObjectId, ref: "User" },
        timestamp: { type: Date },
    },
    { _id: false }
);

const conversationSchema = new Schema<IConversation>(
    {
        isGroupChat: {
            type: Boolean,
            default: false,
        },
        groupName: {
            type: String,
            trim: true,
            maxlength: 50,
        },
        groupAvatarUrl: {
            type: String,
            default: null,
        },
        participants: [
            {
                type: Schema.Types.ObjectId,
                ref: "User",
                required: true,
            },
        ],
        admins: [
            {
                type: Schema.Types.ObjectId,
                ref: "User",
            },
        ],
        lastMessage: {
            type: lastMessageSchema,
            default: null,
        },
        /* ── Disappearing Messages Default ──────────── */
        disappearingMessageExpiry: {
            type: Number, // seconds; 0 = disabled
            default: 0,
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

/* ── Indexes ─────────────────────────────────────── */
// Find all conversations for a user, sorted by most recent
conversationSchema.index({ participants: 1, updatedAt: -1 });

// Unique 1-on-1 constraint: prevents duplicate DMs
conversationSchema.index(
    { participants: 1, isGroupChat: 1 },
    {
        unique: true,
        partialFilterExpression: { isGroupChat: false },
    }
);

export const Conversation: Model<IConversation> = mongoose.model(
    "Conversation",
    conversationSchema
);
