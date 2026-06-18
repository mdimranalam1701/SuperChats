import { io, Socket } from "socket.io-client";
import { Message, MessageReaction } from "../api/messages";

/* ── Server-to-Client events ── */
export interface ServerToClientEvents {
    receive_message: (message: Message) => void;
    user_typing: (data: {
        userId: string;
        conversationId: string;
        isTyping: boolean;
    }) => void;
    user_online: (data: { userId: string; status: string }) => void;
    message_status_update: (data: {
        messageId: string;
        status: string;
        conversationId: string;
    }) => void;
    reaction_update: (data: {
        messageId: string;
        conversationId: string;
        reactions: MessageReaction[];
    }) => void;
    thread_reply: (data: {
        parentMessageId: string;
        message: Message;
    }) => void;
    e2ee_key_exchange: (data: {
        fromUserId: string;
        publicKey: string;
    }) => void;
}

/* ── Client-to-Server events ── */
export interface ClientToServerEvents {
    send_message: (
        payload: {
            conversationId: string;
            messageType?: string;
            body?: string;
            mediaUrl?: string;
            mediaMimeType?: string;
            replyTo?: {
                messageId: string;
                body?: string;
                senderName?: string;
                messageType?: string;
            };
            threadId?: string;
            expiresInSeconds?: number;
            isEncrypted?: boolean;
        },
        ack?: (response: { success: boolean; data?: any; error?: string }) => void
    ) => void;
    typing_indicator: (data: {
        conversationId: string;
        isTyping: boolean;
    }) => void;
    mark_read: (data: {
        conversationId: string;
        messageIds: string[];
    }) => void;
    join_room: (conversationId: string) => void;
    add_reaction: (data: {
        messageId: string;
        emoji: string;
        conversationId: string;
    }) => void;
    remove_reaction: (data: {
        messageId: string;
        emoji: string;
        conversationId: string;
    }) => void;
    send_thread_reply: (
        payload: {
            parentMessageId: string;
            conversationId: string;
            messageType?: string;
            body?: string;
            mediaUrl?: string;
            mediaMimeType?: string;
        },
        ack?: (response: { success: boolean; data?: any; error?: string }) => void
    ) => void;
    exchange_e2ee_keys: (data: {
        targetUserId: string;
        publicKey: string;
    }) => void;
}

let socket: Socket<ServerToClientEvents, ClientToServerEvents> | null = null;

export function getSocket(): Socket<
    ServerToClientEvents,
    ClientToServerEvents
> | null {
    return socket;
}

export function connectSocket(token: string): Socket<
    ServerToClientEvents,
    ClientToServerEvents
> {
    if (socket?.connected) return socket;

    socket = io({
        auth: { token },
        transports: ["websocket", "polling"],
        reconnection: true,
        reconnectionAttempts: 10,
        reconnectionDelay: 1000,
    });

    socket.on("connect", () => {
        console.log("[Socket] Connected:", socket?.id);
    });

    socket.on("disconnect", (reason) => {
        console.log("[Socket] Disconnected:", reason);
    });

    socket.on("connect_error", (err) => {
        console.error("[Socket] Connection error:", err.message);
    });

    return socket;
}

export function disconnectSocket() {
    if (socket) {
        socket.disconnect();
        socket = null;
    }
}
