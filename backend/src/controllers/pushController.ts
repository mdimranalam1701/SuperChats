import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { registerPushToken, removePushToken } from "../services/push.js";
import { sendSuccess } from "../utils/response.js";

/* ── Validation Schemas ─────────────────────────────── */

export const registerTokenSchema = z.object({
    pushToken: z.string().min(1),
    platform: z.enum(["ios", "android"]),
});

/* ── Controllers ────────────────────────────────────── */

export async function registerToken(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const { pushToken, platform } = req.body;
        await registerPushToken(req.userId!, pushToken, platform);
        sendSuccess(res, null, 200, "Push token registered");
    } catch (err) {
        next(err);
    }
}

export async function unregisterToken(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        await removePushToken(req.userId!);
        sendSuccess(res, null, 200, "Push token removed");
    } catch (err) {
        next(err);
    }
}
