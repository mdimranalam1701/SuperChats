import { Router } from "express";
import {
    createStatus,
    getContactStatuses,
    getUserStatuses,
    viewStatus,
    deleteStatus,
    getStatusViewers,
    createStatusSchema,
} from "../controllers/statusController.js";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

export const statusRouter = Router();

/* All status routes require authentication */
statusRouter.use(authenticate);

/* ── CRUD ───────────────────────────────────────────── */
statusRouter.post("/", validate({ body: createStatusSchema }), createStatus);
statusRouter.get("/", getContactStatuses);
statusRouter.get("/user/:userId", getUserStatuses);
statusRouter.delete("/:statusId", deleteStatus);

/* ── View tracking ──────────────────────────────────── */
statusRouter.post("/:statusId/view", viewStatus);
statusRouter.get("/:statusId/viewers", getStatusViewers);
