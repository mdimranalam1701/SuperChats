import rateLimit from "express-rate-limit";
import { config } from "../config/index.js";

/**
 * General API rate limiter.
 */
export const apiLimiter = rateLimit({
    windowMs: config.rateLimit.windowMs,
    max: config.rateLimit.max,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        error: "Too many requests, please try again later",
    },
});

/**
 * Stricter limiter for auth endpoints (brute-force protection).
 */
export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 20, // 20 attempts per window
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        error: "Too many authentication attempts, please try again later",
    },
});
