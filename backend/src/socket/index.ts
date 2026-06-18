import { Server as HttpServer } from "http";
import { Server, Socket } from "socket.io";
import jwt from "jsonwebtoken";
import { config } from "../config/index.js";
import { ITokenPayload, ServerToClientEvents, ClientToServerEvents } from "../types/index.js";
import { Message } from "../models/Message.js";
import { Conversation } from "../models/Conversation.js";
import { User } from "../models/User.js";
import { sendPushNotification } from "../services/push.js";

/* ── In-memory maps (swap for Redis in production) ── */
const socketToUser = new Map<string, string>();   // socketId → userId
const userToSocket = new Map<string, string>();    // userId   → socketId
const typingTimers = new Map<string, NodeJS.Timeout>();

export function initializeSocket(httpServer: HttpServer): Server {
    const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
        cors: {
            origin: config.cors.origin === "*" ? true : config.cors.origin,
            credentials: true,
            methods: ["GET", "POST"],
        },
        pingTimeout: 60_000,
        pingInterval: 25_000,
        transports: ["websocket", "polling"],
    });

    /* ── Auth middleware ────────────────────────────── */
    io.use((socket, next) => {
        const token =
            socket.handshake.auth?.token ??
            socket.handshake.headers?.authorization?.split(" ")[1];

        if (!token) {
            return next(new Error("Authentication token required"));
        }

        try {
            const payload = jwt.verify(token, config.jwt.accessSecret) as ITokenPayload;
            (socket as any).userId = payload.userId;
            next();
        } catch {
            next(new Error("Invalid or expired token"));
        }
    });

    /* ── Connection handler ────────────────────────── */
    io.on("connection", async (socket: Socket) => {
        const userId = (socket as any).userId as string;

        // Map socket ↔ user
        socketToUser.set(socket.id, userId);
        userToSocket.set(userId, socket.id);

        console.log(`[SOCKET] User ${userId} connected (${socket.id})`);

        // Update user status
        await User.findByIdAndUpdate(userId, {
            status: "online",
            lastSeen: new Date(),
        });

        // Broadcast online status
        socket.broadcast.emit("user_online", { userId, status: "online" });

        // Auto-join user's conversation rooms
        const conversations = await Conversation.find({
            participants: userId,
        }).select("_id");

        conversations.forEach((conv) => {
            socket.join(conv._id.toString());
        });

        /* ── send_message ───────────────────────────── */
        socket.on("send_message", async (payload, ack) => {
            try {
                const {
                    conversationId, messageType, body, mediaUrl, mediaMimeType,
                    replyTo, threadId, expiresInSeconds, isEncrypted,
                } = payload;

                // Verify membership
                const conversation = await Conversation.findById(conversationId);
                if (!conversation) {
                    ack?.({ success: false, error: "Conversation not found" });
                    return;
                }

                const isMember = conversation.participants.some(
                    (p) => p.toString() === userId
                );
                if (!isMember) {
                    ack?.({ success: false, error: "Not a participant" });
                    return;
                }

                // Build message doc
                const messageDoc: Record<string, any> = {
                    conversationId,
                    senderId: userId,
                    messageType: messageType ?? "text",
                    body: body ?? "",
                    mediaUrl: mediaUrl ?? null,
                    mediaMimeType: mediaMimeType ?? null,
                    status: "sent",
                    isEncrypted: isEncrypted ?? false,
                };

                // Disappearing messages
                if (expiresInSeconds && expiresInSeconds > 0) {
                    messageDoc.expiresAt = new Date(
                        Date.now() + expiresInSeconds * 1000
                    );
                }

                // Reply / Quote
                if (replyTo?.messageId) {
                    messageDoc.replyTo = {
                        messageId: replyTo.messageId,
                        body: replyTo.body ?? "",
                        senderName: replyTo.senderName ?? "",
                        messageType: replyTo.messageType ?? "text",
                    };
                }

                // Thread
                if (threadId) {
                    messageDoc.threadId = threadId;
                }

                // Persist message
                const message = await Message.create(messageDoc);

                // Update thread count if this is a thread reply
                if (threadId) {
                    await Message.findByIdAndUpdate(threadId, {
                        $inc: { threadCount: 1 },
                    });
                }

                // Update conversation snapshot
                const displayText = isEncrypted
                    ? "🔒 Encrypted message"
                    : body?.slice(0, 100) ?? (mediaUrl ? "[Media]" : "");

                conversation.lastMessage = {
                    text: displayText,
                    senderId: userId as any,
                    timestamp: message.createdAt,
                };
                conversation.updatedAt = new Date();
                await conversation.save();

                await message.populate("senderId", "username displayName profilePictureUrl");

                const messageJson = message.toJSON();

                // Emit to room
                io.to(conversationId).emit("receive_message", messageJson as any);

                // If thread reply, also emit thread_reply event
                if (threadId) {
                    io.to(conversationId).emit("thread_reply", {
                        parentMessageId: threadId,
                        message: messageJson as any,
                    });
                }

                // Update delivery status for online participants
                const onlineParticipants = conversation.participants
                    .filter((p) => p.toString() !== userId)
                    .filter((p) => userToSocket.has(p.toString()));

                if (onlineParticipants.length > 0) {
                    await Message.findByIdAndUpdate(message._id, {
                        status: "delivered",
                    });
                    io.to(conversationId).emit("message_status_update", {
                        messageId: message._id.toString(),
                        status: "delivered",
                        conversationId,
                    });
                }

                // Push notifications for offline participants
                const offlineParticipants = conversation.participants
                    .filter((p) => p.toString() !== userId)
                    .filter((p) => !userToSocket.has(p.toString()));

                if (offlineParticipants.length > 0) {
                    const sender = await User.findById(userId).select("displayName");
                    for (const participantId of offlineParticipants) {
                        sendPushNotification(
                            participantId.toString(),
                            sender?.displayName ?? "Someone",
                            displayText,
                            { conversationId, type: "new_message" }
                        ).catch(() => { });
                    }
                }

                ack?.({ success: true, data: messageJson });
            } catch (err: any) {
                console.error("[SOCKET] send_message error:", err);
                ack?.({ success: false, error: err.message ?? "Internal error" });
            }
        });

        /* ── typing_indicator ────────────────────────── */
        socket.on("typing_indicator", ({ conversationId, isTyping }) => {
            const timerKey = `${userId}:${conversationId}`;

            // Clear existing timer
            if (typingTimers.has(timerKey)) {
                clearTimeout(typingTimers.get(timerKey)!);
                typingTimers.delete(timerKey);
            }

            // Broadcast typing state
            socket.to(conversationId).emit("user_typing", {
                userId,
                conversationId,
                isTyping,
            });

            // Auto-stop typing after 3s of silence
            if (isTyping) {
                const timer = setTimeout(() => {
                    socket.to(conversationId).emit("user_typing", {
                        userId,
                        conversationId,
                        isTyping: false,
                    });
                    typingTimers.delete(timerKey);
                }, 3_000);
                typingTimers.set(timerKey, timer);
            }
        });

        /* ── mark_read ───────────────────────────────── */
        socket.on("mark_read", async ({ conversationId, messageIds }) => {
            try {
                await Message.updateMany(
                    {
                        conversationId,
                        _id: { $in: messageIds },
                        senderId: { $ne: userId },
                        readBy: { $ne: userId },
                    },
                    {
                        $addToSet: { readBy: userId },
                        status: "read",
                    }
                );

                // Notify room with the last message ID for status update
                const lastId = messageIds[messageIds.length - 1];
                io.to(conversationId).emit("message_status_update", {
                    messageId: lastId,
                    status: "read",
                    conversationId,
                });
            } catch (err) {
                console.error("[SOCKET] mark_read error:", err);
            }
        });

        /* ── join_room (for new conversations) ───────── */
        socket.on("join_room", (conversationId) => {
            socket.join(conversationId);
            console.log(`[SOCKET] User ${userId} joined room ${conversationId}`);
        });

        /* ── add_reaction ───────────────────────────── */
        socket.on("add_reaction", async ({ messageId, emoji, conversationId }) => {
            try {
                const message = await Message.findById(messageId);
                if (!message) return;

                // Remove existing reaction from this user for this emoji
                message.reactions = message.reactions.filter(
                    (r) => !(r.userId.toString() === userId && r.emoji === emoji)
                );

                // Add the new reaction
                message.reactions.push({ userId: userId as any, emoji });
                await message.save();

                io.to(conversationId).emit("reaction_update", {
                    messageId,
                    conversationId,
                    reactions: message.reactions,
                });
            } catch (err) {
                console.error("[SOCKET] add_reaction error:", err);
            }
        });

        /* ── remove_reaction ────────────────────────── */
        socket.on("remove_reaction", async ({ messageId, emoji, conversationId }) => {
            try {
                const message = await Message.findById(messageId);
                if (!message) return;

                message.reactions = message.reactions.filter(
                    (r) => !(r.userId.toString() === userId && r.emoji === emoji)
                );
                await message.save();

                io.to(conversationId).emit("reaction_update", {
                    messageId,
                    conversationId,
                    reactions: message.reactions,
                });
            } catch (err) {
                console.error("[SOCKET] remove_reaction error:", err);
            }
        });

        /* ── send_thread_reply ──────────────────────── */
        socket.on("send_thread_reply", async (payload, ack) => {
            try {
                const {
                    parentMessageId, conversationId,
                    messageType, body, mediaUrl, mediaMimeType,
                } = payload;

                // Verify parent message exists
                const parentMessage = await Message.findById(parentMessageId);
                if (!parentMessage) {
                    ack?.({ success: false, error: "Parent message not found" });
                    return;
                }

                // Verify membership
                const conversation = await Conversation.findById(conversationId);
                if (!conversation) {
                    ack?.({ success: false, error: "Conversation not found" });
                    return;
                }

                const isMember = conversation.participants.some(
                    (p) => p.toString() === userId
                );
                if (!isMember) {
                    ack?.({ success: false, error: "Not a participant" });
                    return;
                }

                const message = await Message.create({
                    conversationId,
                    senderId: userId,
                    messageType: messageType ?? "text",
                    body: body ?? "",
                    mediaUrl: mediaUrl ?? null,
                    mediaMimeType: mediaMimeType ?? null,
                    status: "sent",
                    threadId: parentMessageId,
                });

                // Increment thread count
                await Message.findByIdAndUpdate(parentMessageId, {
                    $inc: { threadCount: 1 },
                });

                await message.populate("senderId", "username displayName profilePictureUrl");

                const messageJson = message.toJSON();

                // Emit to room
                io.to(conversationId).emit("thread_reply", {
                    parentMessageId,
                    message: messageJson as any,
                });

                ack?.({ success: true, data: messageJson });
            } catch (err: any) {
                console.error("[SOCKET] send_thread_reply error:", err);
                ack?.({ success: false, error: err.message ?? "Internal error" });
            }
        });

        /* ── exchange_e2ee_keys ─────────────────────── */
        socket.on("exchange_e2ee_keys", async ({ targetUserId, publicKey }) => {
            try {
                // Store sender's public key
                await User.findByIdAndUpdate(userId, { e2eePublicKey: publicKey });

                // Forward to target user if online
                const targetSocketId = userToSocket.get(targetUserId);
                if (targetSocketId) {
                    const senderKey = await User.findById(userId).select("e2eePublicKey");
                    io.to(targetSocketId).emit("e2ee_key_exchange", {
                        fromUserId: userId,
                        publicKey: senderKey?.e2eePublicKey ?? publicKey,
                    });
                }
            } catch (err) {
                console.error("[SOCKET] exchange_e2ee_keys error:", err);
            }
        });

        /* ── Disconnect ─────────────────────────────── */
        socket.on("disconnect", async (reason) => {
            console.log(`[SOCKET] User ${userId} disconnected (${reason})`);

            socketToUser.delete(socket.id);
            userToSocket.delete(userId);

            // Clean up typing timers
            for (const [key, timer] of typingTimers.entries()) {
                if (key.startsWith(userId)) {
                    clearTimeout(timer);
                    typingTimers.delete(key);
                }
            }

            await User.findByIdAndUpdate(userId, {
                status: "offline",
                lastSeen: new Date(),
            });

            socket.broadcast.emit("user_online", { userId, status: "offline" });
        });
    });

    return io;
}
