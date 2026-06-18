import { Router } from "express";
import { authRouter } from "./auth.routes.js";
import { userRouter } from "./user.routes.js";
import { conversationRouter } from "./conversation.routes.js";
import { messageRouter } from "./message.routes.js";
import { mediaRouter } from "./media.routes.js";
import { searchRouter, threadRouter, galleryRouter } from "./search.routes.js";
import { e2eeRouter } from "./e2ee.routes.js";
import { pushRouter } from "./push.routes.js";
import { smartReplyRouter } from "./smartReply.routes.js";
import { statusRouter } from "./status.routes.js";
import { apiLimiter } from "../middleware/rateLimiter.js";

export const apiRouter = Router();

/* ── Apply general rate limit to all API routes ─── */
apiRouter.use(apiLimiter);

/* ── Mount sub-routers ────────────────────────────── */
apiRouter.use("/auth", authRouter);
apiRouter.use("/users", userRouter);
apiRouter.use("/conversations", conversationRouter);
apiRouter.use("/messages", messageRouter);
apiRouter.use("/media", mediaRouter);
apiRouter.use("/search", searchRouter);
apiRouter.use("/threads", threadRouter);
apiRouter.use("/gallery", galleryRouter);
apiRouter.use("/e2ee", e2eeRouter);
apiRouter.use("/push", pushRouter);
apiRouter.use("/smart-replies", smartReplyRouter);
apiRouter.use("/status", statusRouter);
