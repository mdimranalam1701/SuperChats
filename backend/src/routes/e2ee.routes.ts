import { Router } from "express";
import {
    storePublicKey,
    getPublicKey,
    getConversationKeys,
    storePublicKeySchema,
} from "../controllers/e2eeController.js";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

export const e2eeRouter = Router();

e2eeRouter.use(authenticate);

e2eeRouter.post("/keys", validate({ body: storePublicKeySchema }), storePublicKey);
e2eeRouter.get("/keys/:userId", getPublicKey);
e2eeRouter.get("/keys/conversation/:conversationId", getConversationKeys);
