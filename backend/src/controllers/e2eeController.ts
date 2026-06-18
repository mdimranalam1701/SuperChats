import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { User } from "../models/User.js";
import { Conversation } from "../models/Conversation.js";
import { NotFoundError, ForbiddenError } from "../utils/errors.js";
import { sendSuccess } from "../utils/response.js";

/* ── Validation Schemas ─────────────────────────────── */

export const storePublicKeySchema = z.object({
    publicKey: z.string().min(1),
});

export const getPublicKeyParamsSchema = z.object({
    userId: z.string().length(24),
});

export const getConversationKeysSchema = z.object({
    conversationId: z.string().length(24),
});

/* ── Controllers ────────────────────────────────────── */

/**
 * Store the authenticated user's E2EE public key.
 */
export async function storePublicKey(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const { publicKey } = req.body;

        await User.findByIdAndUpdate(req.userId, { e2eePublicKey: publicKey });

        sendSuccess(res, null, 200, "Public key stored");
    } catch (err) {
        next(err);
    }
}

/**
 * Get a specific user's E2EE public key.
 */
export async function getPublicKey(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const user = await User.findById(req.params.userId).select(
            "e2eePublicKey username displayName"
        );

        if (!user) throw new NotFoundError("User");

        sendSuccess(res, {
            userId: user._id,
            publicKey: user.e2eePublicKey,
            username: user.username,
            displayName: user.displayName,
        });
    } catch (err) {
        next(err);
    }
}

/**
 * Get all public keys for participants in a conversation.
 * Used to bootstrap E2EE when opening a chat.
 */
export async function getConversationKeys(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const { conversationId } = req.params;

        const conversation = await Conversation.findById(conversationId);
        if (!conversation) throw new NotFoundError("Conversation");

        const isMember = conversation.participants.some(
            (p) => p.toString() === req.userId
        );
        if (!isMember) throw new ForbiddenError("Not a participant");

        const participants = await User.find({
            _id: { $in: conversation.participants },
        }).select("_id username displayName e2eePublicKey");

        sendSuccess(res, {
            participants: participants.map((p) => ({
                userId: p._id,
                username: p.username,
                displayName: p.displayName,
                publicKey: p.e2eePublicKey,
            })),
        });
    } catch (err) {
        next(err);
    }
}
