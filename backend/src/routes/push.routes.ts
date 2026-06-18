import { Router } from "express";
import {
    registerToken,
    unregisterToken,
    registerTokenSchema,
} from "../controllers/pushController.js";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

export const pushRouter = Router();

pushRouter.use(authenticate);

pushRouter.post("/register", validate({ body: registerTokenSchema }), registerToken);
pushRouter.delete("/unregister", unregisterToken);
