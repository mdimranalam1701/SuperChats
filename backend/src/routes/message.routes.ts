import { Router } from "express";
import {
    getMessages,
    sendMessage,
    editMessage,
    deleteMessage,
    messageQuerySchema,
    editMessageSchema,
} from "../controllers/messageController.js";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

export const messageRouter = Router();

/* All message routes require authentication */
messageRouter.use(authenticate);

messageRouter.get("/", validate({ query: messageQuerySchema }), getMessages);
messageRouter.post("/", sendMessage);
messageRouter.patch("/:id", validate({ body: editMessageSchema }), editMessage);
messageRouter.delete("/:id", deleteMessage);
