import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config/index.js";
import { ITokenPayload } from "../types/index.js";
import { UnauthorizedError } from "../utils/errors.js";

/**
 * Extracts and verifies JWT from Authorization header.
 * Attaches userId to req.userId on success.
 */
export function authenticate(
    req: Request,
    _res: Response,
    next: NextFunction
): void {
    const header = req.headers.authorization;

    if (!header || !header.startsWith("Bearer ")) {
        throw new UnauthorizedError("Missing or malformed Authorization header");
    }

    const token = header.split(" ")[1];

    try {
        const payload = jwt.verify(token, config.jwt.accessSecret) as ITokenPayload;
        req.userId = payload.userId;
        next();
    } catch (err) {
        if (err instanceof jwt.TokenExpiredError) {
            throw new UnauthorizedError("Access token expired");
        }
        throw new UnauthorizedError("Invalid access token");
    }
}
