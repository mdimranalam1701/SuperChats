import { io, Socket } from "socket.io-client";
import { getAccessToken } from "../api/client";
import type {
    ServerToClientEvents,
    ClientToServerEvents,
} from "../types";

const WS_URL = process.env.EXPO_PUBLIC_WS_URL ?? "ws://localhost:3000";

type TypedSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let socket: TypedSocket | null = null;

/**
 * Initialize or return existing socket connection.
 * Authenticates using the stored JWT access token.
 */
export async function getSocket(): Promise<TypedSocket> {
    if (socket?.connected) {
        return socket;
    }

    const token = await getAccessToken();
    if (!token) {
        throw new Error("Cannot connect socket — no access token");
    }

    socket = io(WS_URL, {
        auth: { token },
        transports: ["websocket", "polling"],
        reconnection: true,
        reconnectionAttempts: 10,
        reconnectionDelay: 1_000,
        reconnectionDelayMax: 10_000,
        timeout: 10_000,
    }) as TypedSocket;

    socket.on("connect", () => {
        console.log("[SOCKET] Connected:", socket?.id);
    });

    socket.on("disconnect", (reason) => {
        console.log("[SOCKET] Disconnected:", reason);
    });

    socket.on("connect_error", (err) => {
        console.error("[SOCKET] Connection error:", err.message);
    });

    return socket;
}

/**
 * Disconnect and cleanup socket.
 */
export function disconnectSocket(): void {
    if (socket) {
        socket.disconnect();
        socket = null;
    }
}

/**
 * Send a message via socket with acknowledgement.
 */
export async function emitMessage(payload: {
    conversationId: string;
    messageType?: string;
    body?: string;
    mediaUrl?: string;
    mediaMimeType?: string;
    replyTo?: { messageId: string; body: string; senderName: string; messageType: string };
    threadId?: string;
    expiresInSeconds?: number;
    isEncrypted?: boolean;
}): Promise<{ success: boolean; data?: any; error?: string }> {
    const s = await getSocket();
    return new Promise((resolve) => {
        s.emit("send_message", payload as any, (response) => {
            resolve(response);
        });
    });
}

/**
 * Emit typing indicator.
 */
export async function emitTyping(
    conversationId: string,
    isTyping: boolean
): Promise<void> {
    const s = await getSocket();
    s.emit("typing_indicator", { conversationId, isTyping });
}

/**
 * Mark messages as read.
 */
export async function emitMarkRead(
    conversationId: string,
    messageIds: string[]
): Promise<void> {
    const s = await getSocket();
    s.emit("mark_read", { conversationId, messageIds });
}

/**
 * Join a conversation room.
 */
export async function emitJoinRoom(conversationId: string): Promise<void> {
    const s = await getSocket();
    s.emit("join_room", conversationId);
}

/**
 * Add an emoji reaction to a message.
 */
export async function emitAddReaction(
    messageId: string,
    emoji: string,
    conversationId: string
): Promise<void> {
    const s = await getSocket();
    s.emit("add_reaction", { messageId, emoji, conversationId });
}

/**
 * Remove an emoji reaction from a message.
 */
export async function emitRemoveReaction(
    messageId: string,
    emoji: string,
    conversationId: string
): Promise<void> {
    const s = await getSocket();
    s.emit("remove_reaction", { messageId, emoji, conversationId });
}

/**
 * Send a thread reply via socket.
 */
export async function emitThreadReply(payload: {
    parentMessageId: string;
    conversationId: string;
    messageType?: string;
    body?: string;
    mediaUrl?: string;
    mediaMimeType?: string;
}): Promise<{ success: boolean; data?: any; error?: string }> {
    const s = await getSocket();
    return new Promise((resolve) => {
        s.emit("send_thread_reply", payload as any, (response) => {
            resolve(response);
        });
    });
}

/**
 * Exchange E2EE public keys with another user.
 */
export async function emitExchangeKeys(
    targetUserId: string,
    publicKey: string
): Promise<void> {
    const s = await getSocket();
    s.emit("exchange_e2ee_keys", { targetUserId, publicKey });
}
