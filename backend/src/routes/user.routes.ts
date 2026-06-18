import { Router } from "express";
import {
    getMe,
    updateProfile,
    getUserById,
    searchUsers,
    updateProfileSchema,
    searchUsersQuerySchema,
} from "../controllers/userController.js";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

export const userRouter = Router();

/* All user routes require authentication */
userRouter.use(authenticate);

userRouter.get("/me", getMe);
userRouter.patch("/me", validate({ body: updateProfileSchema }), updateProfile);
userRouter.get("/search", validate({ query: searchUsersQuerySchema }), searchUsers);
userRouter.get("/:id", getUserById);
