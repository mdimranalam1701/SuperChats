import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { Conversation } from "../models/Conversation.js";
import { User } from "../models/User.js";
import { NotFoundError, ForbiddenError, ConflictError } from "../utils/errors.js";
import { sendSuccess, sendPaginated } from "../utils/response.js";

/* ── Validation Schemas ─────────────────────────────── */

export const createConversationSchema = z.object({
    participantIds: z
        .array(z.string().length(24))
        .min(1)
        .max(100),
    isGroupChat: z.boolean().default(false),
    groupName: z.string().min(1).max(50).optional(),
});

export const conversationQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
});

/* ── Controllers ────────────────────────────────────── */

export async function getConversations(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const { page, limit } = req.query as unknown as {
            page: number;
            limit: number;
        };

        const skip = (page - 1) * limit;

        const filter = { participants: req.userId };

        const [conversations, total] = await Promise.all([
            Conversation.find(filter)
                .populate("participants", "username displayName profilePictureUrl status")
                .sort({ updatedAt: -1 })
                .skip(skip)
                .limit(limit),
            Conversation.countDocuments(filter),
        ]);

        sendPaginated(res, conversations, total, page, limit);
    } catch (err) {
        next(err);
    }
}

export async function createConversation(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const { participantIds, isGroupChat, groupName } = req.body;
        const currentUserId = req.userId!;

        // Ensure creator is always a participant
        const allParticipants = Array.from(
            new Set([currentUserId, ...participantIds])
        );

        // Validate all participants exist
        const existingUsers = await User.countDocuments({
            _id: { $in: allParticipants },
        });
        if (existingUsers !== allParticipants.length) {
            throw new NotFoundError("One or more participants");
        }

        // For 1-on-1 chats, check for existing conversation
        if (!isGroupChat && allParticipants.length === 2) {
            const existing = await Conversation.findOne({
                isGroupChat: false,
                participants: { $all: allParticipants, $size: 2 },
            }).populate(
                "participants",
                "username displayName profilePictureUrl status"
            );

            if (existing) {
                sendSuccess(res, existing, 200, "Conversation already exists");
                return;
            }
        }

        const conversation = await Conversation.create({
            isGroupChat,
            groupName: isGroupChat ? groupName : undefined,
            participants: allParticipants,
            admins: isGroupChat ? [currentUserId] : undefined,
        });

        await conversation.populate(
            "participants",
            "username displayName profilePictureUrl status"
        );

        // Notify participants via socket (handled by the socket layer)
        sendSuccess(res, conversation, 201, "Conversation created");
    } catch (err) {
        next(err);
    }
}

export async function getConversationById(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const conversation = await Conversation.findById(req.params.id).populate(
            "participants",
            "username displayName profilePictureUrl status"
        );

        if (!conversation) throw new NotFoundError("Conversation");

        // Verify membership
        const isMember = conversation.participants.some(
            (p) => p._id.toString() === req.userId
        );
        if (!isMember) throw new ForbiddenError("Not a participant");

        sendSuccess(res, conversation);
    } catch (err) {
        next(err);
    }
}

/* ── Update Conversation (group name, avatar) ──────── */

export const updateConversationSchema = z.object({
    groupName: z.string().min(1).max(50).optional(),
    groupAvatarUrl: z.string().url().nullable().optional(),
    disappearingMessageExpiry: z.number().int().min(0).optional(),
});

export async function updateConversation(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const conversation = await Conversation.findById(req.params.id);
        if (!conversation) throw new NotFoundError("Conversation");
        if (!conversation.isGroupChat) throw new ForbiddenError("Only group chats can be updated");

        // Only admins can update
        const isAdmin = conversation.admins?.some(
            (a) => a.toString() === req.userId
        );
        if (!isAdmin) throw new ForbiddenError("Only admins can update the group");

        const updates = req.body;
        Object.assign(conversation, updates);
        await conversation.save();

        await conversation.populate(
            "participants",
            "username displayName profilePictureUrl status"
        );

        sendSuccess(res, conversation, 200, "Conversation updated");
    } catch (err) {
        next(err);
    }
}

/* ── Add Participants ─────────────────────────────── */

export const addParticipantsSchema = z.object({
    participantIds: z.array(z.string().length(24)).min(1).max(50),
});

export async function addParticipants(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const conversation = await Conversation.findById(req.params.id);
        if (!conversation) throw new NotFoundError("Conversation");
        if (!conversation.isGroupChat) throw new ForbiddenError("Not a group chat");

        const isMember = conversation.participants.some(
            (p) => p.toString() === req.userId
        );
        if (!isMember) throw new ForbiddenError("Not a participant");

        const { participantIds } = req.body;
        const newParticipants = participantIds.filter(
            (id: string) => !conversation.participants.some((p) => p.toString() === id)
        );

        // Validate users exist
        const existingCount = await User.countDocuments({
            _id: { $in: newParticipants },
        });
        if (existingCount !== newParticipants.length) {
            throw new NotFoundError("One or more users");
        }

        conversation.participants.push(...newParticipants);
        await conversation.save();

        await conversation.populate(
            "participants",
            "username displayName profilePictureUrl status"
        );

        sendSuccess(res, conversation, 200, "Participants added");
    } catch (err) {
        next(err);
    }
}

/* ── Remove Participant ───────────────────────────── */

export async function removeParticipant(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const { id, userId: targetUserId } = req.params;
        const conversation = await Conversation.findById(id);
        if (!conversation) throw new NotFoundError("Conversation");
        if (!conversation.isGroupChat) throw new ForbiddenError("Not a group chat");

        // Only admins can remove others; anyone can remove themselves (leave)
        const isAdmin = conversation.admins?.some(
            (a) => a.toString() === req.userId
        );
        const isLeaving = targetUserId === req.userId;

        if (!isAdmin && !isLeaving) {
            throw new ForbiddenError("Only admins can remove participants");
        }

        // Can't remove the last admin
        if (isAdmin && conversation.admins?.length === 1 && targetUserId === req.userId) {
            throw new ForbiddenError("Transfer admin role before leaving");
        }

        conversation.participants = conversation.participants.filter(
            (p) => p.toString() !== targetUserId
        );

        // Remove from admins if applicable
        if (conversation.admins) {
            conversation.admins = conversation.admins.filter(
                (a) => a.toString() !== targetUserId
            );
        }

        await conversation.save();

        await conversation.populate(
            "participants",
            "username displayName profilePictureUrl status"
        );

        sendSuccess(res, conversation, 200, isLeaving ? "Left conversation" : "Participant removed");
    } catch (err) {
        next(err);
    }
}
