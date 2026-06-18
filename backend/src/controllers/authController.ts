import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { config } from "../config/index.js";
import { User } from "../models/User.js";
import { ITokenPayload, IAuthTokens } from "../types/index.js";
import {
    UnauthorizedError,
    ConflictError,
    NotFoundError,
} from "../utils/errors.js";
import { sendSuccess } from "../utils/response.js";

/* ── Validation Schemas ─────────────────────────────── */

export const registerSchema = z.object({
    phoneNumber: z.string().regex(/^\+[1-9]\d{1,14}$/, "Invalid E.164 phone number"),
    username: z
        .string()
        .min(3)
        .max(30)
        .regex(/^[a-z0-9_.]+$/, "Only lowercase alphanumeric, underscores, dots"),
    displayName: z.string().min(1).max(50),
    password: z.string().min(8).max(128),
});

export const loginSchema = z.object({
    identifier: z.string().min(1), // phone or username
    password: z.string().min(1),
});

export const refreshTokenSchema = z.object({
    refreshToken: z.string().min(1),
});

/* ── Helpers ────────────────────────────────────────── */

function generateTokens(userId: string): IAuthTokens {
    const accessToken = jwt.sign(
        { userId } as ITokenPayload,
        config.jwt.accessSecret,
        { expiresIn: config.jwt.accessExpiry }
    );

    const refreshToken = jwt.sign(
        { userId } as ITokenPayload,
        config.jwt.refreshSecret,
        { expiresIn: config.jwt.refreshExpiry }
    );

    return { accessToken, refreshToken };
}

/* ── Controllers ────────────────────────────────────── */

export async function register(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const { phoneNumber, username, displayName, password } = req.body;

        // Check uniqueness
        const existing = await User.findOne({
            $or: [{ phoneNumber }, { username }],
        });

        if (existing) {
            throw new ConflictError(
                existing.phoneNumber === phoneNumber
                    ? "Phone number already registered"
                    : "Username already taken"
            );
        }

        // Create user — password hash is handled by the pre-save hook
        const user = await User.create({
            phoneNumber,
            username,
            displayName,
            passwordHash: password, // plain — the model hook hashes it
        });

        const tokens = generateTokens(user._id.toString());

        // Store refresh token
        user.refreshToken = tokens.refreshToken;
        await user.save({ validateBeforeSave: false });

        sendSuccess(res, { user, ...tokens }, 201, "Registration successful");
    } catch (err) {
        next(err);
    }
}

export async function login(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const { identifier, password } = req.body;

        // Find by phone or username, explicitly select passwordHash
        const user = await User.findOne({
            $or: [{ phoneNumber: identifier }, { username: identifier }],
        }).select("+passwordHash +refreshToken");

        if (!user) {
            throw new UnauthorizedError("Invalid credentials");
        }

        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            throw new UnauthorizedError("Invalid credentials");
        }

        const tokens = generateTokens(user._id.toString());

        user.refreshToken = tokens.refreshToken;
        user.status = "online";
        user.lastSeen = new Date();
        await user.save({ validateBeforeSave: false });

        sendSuccess(res, { user, ...tokens }, 200, "Login successful");
    } catch (err) {
        next(err);
    }
}

export async function refreshAccessToken(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const { refreshToken } = req.body;

        // Verify the refresh token
        let payload: ITokenPayload;
        try {
            payload = jwt.verify(refreshToken, config.jwt.refreshSecret) as ITokenPayload;
        } catch {
            throw new UnauthorizedError("Invalid or expired refresh token");
        }

        // Find user and verify the stored token matches
        const user = await User.findById(payload.userId).select("+refreshToken");
        if (!user || user.refreshToken !== refreshToken) {
            throw new UnauthorizedError("Refresh token revoked");
        }

        const tokens = generateTokens(user._id.toString());
        user.refreshToken = tokens.refreshToken;
        await user.save({ validateBeforeSave: false });

        sendSuccess(res, tokens, 200, "Tokens refreshed");
    } catch (err) {
        next(err);
    }
}

export async function logout(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const user = await User.findById(req.userId).select("+refreshToken");
        if (user) {
            user.refreshToken = null;
            user.status = "offline";
            user.lastSeen = new Date();
            await user.save({ validateBeforeSave: false });
        }

        sendSuccess(res, null, 200, "Logged out successfully");
    } catch (err) {
        next(err);
    }
}
