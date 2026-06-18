import { Router } from "express";
import {
    getSmartReplies,
    smartRepliesSchema,
} from "../controllers/smartReplyController.js";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

export const smartReplyRouter = Router();

smartReplyRouter.use(authenticate);

smartReplyRouter.get(
    "/",
    validate({ query: smartRepliesSchema }),
    getSmartReplies
);
