import { Router } from "express";
import {
    searchMessages,
    getThreadMessages,
    getMediaGallery,
    searchMessagesSchema,
    threadMessagesSchema,
    mediaGallerySchema,
} from "../controllers/searchController.js";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

export const searchRouter = Router();
export const threadRouter = Router();
export const galleryRouter = Router();

/* All routes require authentication */
searchRouter.use(authenticate);
threadRouter.use(authenticate);
galleryRouter.use(authenticate);

/* ── Search ─────────────────────────────────────────── */
searchRouter.get(
    "/",
    validate({ query: searchMessagesSchema }),
    searchMessages
);

/* ── Threads ────────────────────────────────────────── */
threadRouter.get(
    "/",
    validate({ query: threadMessagesSchema }),
    getThreadMessages
);

/* ── Media Gallery ──────────────────────────────────── */
galleryRouter.get(
    "/",
    validate({ query: mediaGallerySchema }),
    getMediaGallery
);
