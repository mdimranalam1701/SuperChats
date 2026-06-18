import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { Status } from "../models/Status.js";
import { Conversation } from "../models/Conversation.js";
import { User } from "../models/User.js";
import { sendSuccess } from "../utils/response.js";
import { NotFoundError, ValidationError } from "../utils/errors.js";

/* ── Validation Schemas ─────────────────────────────── */

export const createStatusSchema = z.object({
    mediaUrl: z.string().url(),
    mediaType: z.enum(["image", "video", "text"]),
    caption: z.string().max(500).optional(),
    bgColor: z.string().nullable().optional(),
});

/* ── Controllers ────────────────────────────────────── */

/**
 * Create a new status.
 * Image statuses expire in 24h (displayed 15s to viewers).
 * Video statuses expire in 24h (displayed up to 30s to viewers).
 */
export async function createStatus(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const { mediaUrl, mediaType, caption, bgColor } = req.body;

        // Status expires in 24 hours
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

        const status = await Status.create({
            userId: req.userId,
            mediaUrl,
            mediaType,
            caption: caption || "",
            bgColor: bgColor || null,
            expiresAt,
        });

        await status.populate("userId", "username displayName profilePictureUrl");

        sendSuccess(res, status, 201, "Status created");
    } catch (err) {
        next(err);
    }
}

/**
 * Get statuses from contacts (people the user has conversations with).
 * Groups statuses by user.
 */
export async function getContactStatuses(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        // Find all conversations the user is part of
        const conversations = await Conversation.find({
            participants: req.userId,
        }).select("participants");

        // Collect unique contact IDs
        const contactIds = new Set<string>();
        for (const conv of conversations) {
            for (const p of conv.participants) {
                if (p.toString() !== req.userId) {
                    contactIds.add(p.toString());
                }
            }
        }

        // Get active statuses from contacts
        const contactStatuses = await Status.find({
            userId: { $in: Array.from(contactIds) },
            expiresAt: { $gt: new Date() },
        })
            .populate("userId", "username displayName profilePictureUrl")
            .sort({ createdAt: -1 });

        // Get own statuses
        const ownStatuses = await Status.find({
            userId: req.userId,
            expiresAt: { $gt: new Date() },
        })
            .populate("userId", "username displayName profilePictureUrl")
            .sort({ createdAt: -1 });

        // Group contact statuses by user
        const groupedMap = new Map<string, any>();
        for (const status of contactStatuses) {
            const uid = (status.userId as any)._id.toString();
            if (!groupedMap.has(uid)) {
                groupedMap.set(uid, {
                    user: status.userId,
                    statuses: [],
                    hasUnviewed: false,
                });
            }
            const group = groupedMap.get(uid)!;
            group.statuses.push(status);
            if (!status.viewers.some((v) => v.toString() === req.userId)) {
                group.hasUnviewed = true;
            }
        }

        const contactGroups = Array.from(groupedMap.values());

        sendSuccess(res, {
            own: ownStatuses,
            contacts: contactGroups,
        });
    } catch (err) {
        next(err);
    }
}

/**
 * Get all statuses for a specific user.
 */
export async function getUserStatuses(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const { userId } = req.params;

        const statuses = await Status.find({
            userId,
            expiresAt: { $gt: new Date() },
        })
            .populate("userId", "username displayName profilePictureUrl")
            .sort({ createdAt: 1 }); // Oldest first for viewer playback

        if (statuses.length === 0) {
            throw new NotFoundError("No active statuses");
        }

        sendSuccess(res, statuses);
    } catch (err) {
        next(err);
    }
}

/**
 * Mark a status as viewed by the current user.
 */
export async function viewStatus(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const { statusId } = req.params;

        const status = await Status.findById(statusId);
        if (!status) throw new NotFoundError("Status");

        // Add viewer if not already viewed
        if (!status.viewers.some((v) => v.toString() === req.userId)) {
            status.viewers.push(req.userId as any);
            await status.save();
        }

        sendSuccess(res, { viewed: true });
    } catch (err) {
        next(err);
    }
}

/**
 * Delete a status (only by owner).
 */
export async function deleteStatus(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const { statusId } = req.params;

        const status = await Status.findById(statusId);
        if (!status) throw new NotFoundError("Status");
        if (status.userId.toString() !== req.userId) {
            throw new ValidationError({ statusId: "You can only delete your own status" });
        }

        await Status.findByIdAndDelete(statusId);

        sendSuccess(res, { deleted: true }, 200, "Status deleted");
    } catch (err) {
        next(err);
    }
}

/**
 * Get viewer list for a status (only for owner).
 */
export async function getStatusViewers(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const { statusId } = req.params;

        const status = await Status.findById(statusId).populate(
            "viewers",
            "username displayName profilePictureUrl"
        );
        if (!status) throw new NotFoundError("Status");
        if (status.userId.toString() !== req.userId) {
            throw new ValidationError({ statusId: "Only the owner can view viewers" });
        }

        sendSuccess(res, {
            viewers: status.viewers,
            viewCount: status.viewers.length,
        });
    } catch (err) {
        next(err);
    }
}
