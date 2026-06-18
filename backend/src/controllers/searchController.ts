import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { Message } from "../models/Message.js";
import { Conversation } from "../models/Conversation.js";
import { ForbiddenError, NotFoundError } from "../utils/errors.js";
import { sendSuccess, sendPaginated } from "../utils/response.js";

/* ── Validation Schemas ─────────────────────────────── */

export const searchMessagesSchema = z.object({
    q: z.string().min(1).max(200),
    conversationId: z.string().length(24).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const threadMessagesSchema = z.object({
    parentMessageId: z.string().length(24),
    before: z.string().optional(),
    limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const mediaGallerySchema = z.object({
    conversationId: z.string().length(24),
    messageType: z.enum(["image", "video", "audio", "file"]).optional(),
    before: z.string().optional(),
    limit: z.coerce.number().int().min(1).max(100).default(30),
});

/* ── Controllers ────────────────────────────────────── */

/**
 * Full-text search across messages.
 * Uses MongoDB text index on the `body` field.
 */
export async function searchMessages(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const { q, conversationId, page, limit } = req.query as unknown as {
            q: string;
            conversationId?: string;
            page: number;
            limit: number;
        };

        const skip = (page - 1) * limit;

        // Build filter — only search conversations the user is part of
        const userConversations = await Conversation.find({
            participants: req.userId,
        }).select("_id");

        const convIds = userConversations.map((c) => c._id);
        const filter: Record<string, any> = {
            conversationId: { $in: convIds },
            body: { $regex: q, $options: "i" },
        };

        // Optionally scope to a single conversation
        if (conversationId) {
            const isMember = convIds.some(
                (id) => id.toString() === conversationId
            );
            if (!isMember) throw new ForbiddenError("Not a participant");
            filter.conversationId = conversationId;
        }

        const [messages, total] = await Promise.all([
            Message.find(filter)
                .populate("senderId", "username displayName profilePictureUrl")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),
            Message.countDocuments(filter),
        ]);

        sendPaginated(res, messages, total, page, limit);
    } catch (err) {
        next(err);
    }
}

/**
 * Get messages in a thread.
 */
export async function getThreadMessages(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const { parentMessageId, before, limit } = req.query as unknown as {
            parentMessageId: string;
            before?: string;
            limit: number;
        };

        const parentMessage = await Message.findById(parentMessageId);
        if (!parentMessage) throw new NotFoundError("Parent message");

        // Verify membership
        const conversation = await Conversation.findById(
            parentMessage.conversationId
        );
        if (!conversation) throw new NotFoundError("Conversation");

        const isMember = conversation.participants.some(
            (p) => p.toString() === req.userId
        );
        if (!isMember) throw new ForbiddenError("Not a participant");

        const filter: Record<string, any> = {
            threadId: parentMessageId,
        };

        if (before) {
            const cursorMessage = await Message.findById(before).select("createdAt");
            if (cursorMessage) {
                filter.createdAt = { $lt: cursorMessage.createdAt };
            }
        }

        const messages = await Message.find(filter)
            .populate("senderId", "username displayName profilePictureUrl")
            .sort({ createdAt: -1 })
            .limit(limit);

        sendSuccess(res, {
            parentMessage,
            replies: messages.reverse(),
            hasMore: messages.length === limit,
            totalCount: parentMessage.threadCount,
        });
    } catch (err) {
        next(err);
    }
}

/**
 * Get media gallery for a conversation.
 * Returns only media messages (images, videos, audio, files).
 */
export async function getMediaGallery(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const { conversationId, messageType, before, limit } =
            req.query as unknown as {
                conversationId: string;
                messageType?: string;
                before?: string;
                limit: number;
            };

        // Verify membership
        const conversation = await Conversation.findById(conversationId);
        if (!conversation) throw new NotFoundError("Conversation");

        const isMember = conversation.participants.some(
            (p) => p.toString() === req.userId
        );
        if (!isMember) throw new ForbiddenError("Not a participant");

        const filter: Record<string, any> = {
            conversationId,
            mediaUrl: { $ne: null },
        };

        if (messageType) {
            filter.messageType = messageType;
        } else {
            filter.messageType = { $in: ["image", "video", "audio", "file"] };
        }

        if (before) {
            const cursorMessage = await Message.findById(before).select("createdAt");
            if (cursorMessage) {
                filter.createdAt = { $lt: cursorMessage.createdAt };
            }
        }

        const messages = await Message.find(filter)
            .select("messageType mediaUrl mediaMimeType mediaThumbnail senderId createdAt")
            .populate("senderId", "username displayName")
            .sort({ createdAt: -1 })
            .limit(limit);

        sendSuccess(res, {
            media: messages.reverse(),
            hasMore: messages.length === limit,
        });
    } catch (err) {
        next(err);
    }
}
