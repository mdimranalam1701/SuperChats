import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { Message } from "../models/Message.js";
import { Conversation } from "../models/Conversation.js";
import { ForbiddenError, NotFoundError } from "../utils/errors.js";
import { sendSuccess, sendPaginated } from "../utils/response.js";

/* ── Validation Schemas ─────────────────────────────── */

export const messageQuerySchema = z.object({
    conversationId: z.string().length(24),
    before: z.string().optional(), // Cursor-based: message _id
    limit: z.coerce.number().int().min(1).max(100).default(50),
});

/* ── Controllers ────────────────────────────────────── */

export async function getMessages(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const { conversationId, before, limit } = req.query as unknown as {
            conversationId: string;
            before?: string;
            limit: number;
        };

        // Verify user is a participant
        const conversation = await Conversation.findById(conversationId);
        if (!conversation) throw new NotFoundError("Conversation");

        const isMember = conversation.participants.some(
            (p) => p.toString() === req.userId
        );
        if (!isMember) throw new ForbiddenError("Not a participant");

        // Build query — cursor-based pagination for efficient scrolling
        const filter: Record<string, unknown> = { conversationId };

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

        const total = await Message.countDocuments({ conversationId });

        sendSuccess(res, {
            messages: messages.reverse(), // Return in chronological order
            hasMore: messages.length === limit,
            total,
        });
    } catch (err) {
        next(err);
    }
}

/**
 * REST fallback for sending messages.
 * Primary message flow uses Socket.io — this endpoint is for
 * reliability fallback or initial message creation.
 */
export async function sendMessage(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const { conversationId, messageType, body, mediaUrl, mediaMimeType } =
            req.body;

        // Verify membership
        const conversation = await Conversation.findById(conversationId);
        if (!conversation) throw new NotFoundError("Conversation");

        const isMember = conversation.participants.some(
            (p) => p.toString() === req.userId
        );
        if (!isMember) throw new ForbiddenError("Not a participant");

        const message = await Message.create({
            conversationId,
            senderId: req.userId,
            messageType: messageType ?? "text",
            body: body ?? "",
            mediaUrl: mediaUrl ?? null,
            mediaMimeType: mediaMimeType ?? null,
            status: "sent",
        });

        // Update conversation's lastMessage
        conversation.lastMessage = {
            text: body?.slice(0, 100) ?? (mediaUrl ? "[Media]" : ""),
            senderId: req.userId as any,
            timestamp: message.createdAt,
        };
        conversation.updatedAt = new Date();
        await conversation.save();

        await message.populate(
            "senderId",
            "username displayName profilePictureUrl"
        );

        sendSuccess(res, message, 201, "Message sent");
    } catch (err) {
        next(err);
    }
}

/* ── Edit Message ──────────────────────────────────── */

export const editMessageSchema = z.object({
    body: z.string().min(1).max(5000),
});

export async function editMessage(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const { id } = req.params;
        const { body } = req.body;

        const message = await Message.findById(id);
        if (!message) throw new NotFoundError("Message");

        // Only the sender can edit
        if (message.senderId.toString() !== req.userId) {
            throw new ForbiddenError("You can only edit your own messages");
        }

        // Only text messages can be edited
        if (message.messageType !== "text") {
            throw new ForbiddenError("Only text messages can be edited");
        }

        message.body = body;
        await message.save();

        await message.populate(
            "senderId",
            "username displayName profilePictureUrl"
        );

        sendSuccess(res, message, 200, "Message edited");
    } catch (err) {
        next(err);
    }
}

/* ── Delete Message ────────────────────────────────── */

export async function deleteMessage(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const { id } = req.params;

        const message = await Message.findById(id);
        if (!message) throw new NotFoundError("Message");

        // Only the sender can delete
        if (message.senderId.toString() !== req.userId) {
            throw new ForbiddenError("You can only delete your own messages");
        }

        await Message.findByIdAndDelete(id);

        // Update conversation lastMessage if this was the last message
        const conversation = await Conversation.findById(message.conversationId);
        if (conversation?.lastMessage?.senderId?.toString() === req.userId) {
            const prevMessage = await Message.findOne({
                conversationId: message.conversationId,
                _id: { $ne: id },
            }).sort({ createdAt: -1 });

            if (prevMessage) {
                conversation.lastMessage = {
                    text: prevMessage.body?.slice(0, 100) ?? (prevMessage.mediaUrl ? "[Media]" : ""),
                    senderId: prevMessage.senderId,
                    timestamp: prevMessage.createdAt,
                };
            } else {
                conversation.lastMessage = null;
            }
            await conversation.save();
        }

        sendSuccess(res, null, 200, "Message deleted");
    } catch (err) {
        next(err);
    }
}
