import { Router } from "express";
import {
    register,
    login,
    refreshAccessToken,
    logout,
    registerSchema,
    loginSchema,
    refreshTokenSchema,
} from "../controllers/authController.js";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { authLimiter } from "../middleware/rateLimiter.js";

export const authRouter = Router();

authRouter.post(
    "/register",
    authLimiter,
    validate({ body: registerSchema }),
    register
);

authRouter.post(
    "/login",
    authLimiter,
    validate({ body: loginSchema }),
    login
);

authRouter.post(
    "/refresh",
    validate({ body: refreshTokenSchema }),
    refreshAccessToken
);

authRouter.post("/logout", authenticate, logout);
