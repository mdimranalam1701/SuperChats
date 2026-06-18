import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { User } from "../models/User.js";
import { NotFoundError } from "../utils/errors.js";
import { sendSuccess, sendPaginated } from "../utils/response.js";

/* ── Validation Schemas ─────────────────────────────── */

export const updateProfileSchema = z.object({
    displayName: z.string().min(1).max(50).optional(),
    about: z.string().max(140).optional(),
    profilePictureUrl: z.string().url().nullable().optional(),
    status: z.enum(["online", "offline", "away"]).optional(),
});

export const searchUsersQuerySchema = z.object({
    q: z.string().min(1).max(50),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
});

/* ── Controllers ────────────────────────────────────── */

export async function getMe(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const user = await User.findById(req.userId);
        if (!user) throw new NotFoundError("User");
        sendSuccess(res, user);
    } catch (err) {
        next(err);
    }
}

export async function updateProfile(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const updates = req.body;
        const user = await User.findByIdAndUpdate(req.userId, updates, {
            new: true,
            runValidators: true,
        });

        if (!user) throw new NotFoundError("User");
        sendSuccess(res, user, 200, "Profile updated");
    } catch (err) {
        next(err);
    }
}

export async function getUserById(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const user = await User.findById(req.params.id);
        if (!user) throw new NotFoundError("User");
        sendSuccess(res, user);
    } catch (err) {
        next(err);
    }
}

export async function searchUsers(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const { q, page, limit } = req.query as unknown as {
            q: string;
            page: number;
            limit: number;
        };

        const skip = (page - 1) * limit;

        const filter = {
            _id: { $ne: req.userId }, // Exclude self
            $or: [
                { username: { $regex: q, $options: "i" } },
                { displayName: { $regex: q, $options: "i" } },
            ],
        };

        const [users, total] = await Promise.all([
            User.find(filter)
                .skip(skip)
                .limit(limit)
                .sort({ username: 1 }),
            User.countDocuments(filter),
        ]);

        sendPaginated(res, users, total, page, limit);
    } catch (err) {
        next(err);
    }
}
