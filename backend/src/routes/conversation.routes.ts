import { Router } from "express";
import {
    getConversations,
    createConversation,
    getConversationById,
    updateConversation,
    addParticipants,
    removeParticipant,
    createConversationSchema,
    conversationQuerySchema,
    updateConversationSchema,
    addParticipantsSchema,
} from "../controllers/conversationController.js";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

export const conversationRouter = Router();

/* All conversation routes require authentication */
conversationRouter.use(authenticate);

conversationRouter.get(
    "/",
    validate({ query: conversationQuerySchema }),
    getConversations
);

conversationRouter.post(
    "/",
    validate({ body: createConversationSchema }),
    createConversation
);

conversationRouter.get("/:id", getConversationById);

conversationRouter.patch(
    "/:id",
    validate({ body: updateConversationSchema }),
    updateConversation
);

conversationRouter.post(
    "/:id/participants",
    validate({ body: addParticipantsSchema }),
    addParticipants
);

conversationRouter.delete(
    "/:id/participants/:userId",
    removeParticipant
);
