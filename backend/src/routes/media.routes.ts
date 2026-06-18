import { Router } from "express";
import { getPresignedUrl, directUpload, uploadMiddleware } from "../controllers/mediaController.js";
import { authenticate } from "../middleware/auth.js";

export const mediaRouter = Router();

/* All media routes require authentication */
mediaRouter.use(authenticate);

mediaRouter.get("/presign", getPresignedUrl);
mediaRouter.post("/upload/:folder", uploadMiddleware, directUpload);
