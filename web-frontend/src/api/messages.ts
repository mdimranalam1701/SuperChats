import api from "./axios";
import { User } from "./auth";

export type MessageType = "text" | "image" | "video" | "audio" | "file";
export type MessageStatus = "sent" | "delivered" | "read";

export interface MessageReaction {
    userId: string;
    emoji: string;
}

export interface MessageReplyTo {
    messageId: string;
    body: string;
    senderName: string;
    messageType: MessageType;
}

export interface Message {
    _id: string;
    conversationId: string;
    senderId: User | string;
    messageType: MessageType;
    body: string;
    mediaUrl: string | null;
    mediaMimeType?: string;
    mediaThumbnail?: string | null;
    status: MessageStatus;
    readBy: string[];
    reactions: MessageReaction[];
    replyTo: MessageReplyTo | null;
    threadId: string | null;
    threadCount: number;
    expiresAt: string | null;
    isEncrypted: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface MessagesResponse {
    messages: Message[];
    hasMore: boolean;
    total: number;
}

export const messagesApi = {
    getMessages: (conversationId: string, before?: string, limit = 50) =>
        api.get<{ data: MessagesResponse }>("/messages", {
            params: { conversationId, before, limit },
        }),

    sendMessage: (payload: {
        conversationId: string;
        messageType?: MessageType;
        body?: string;
        mediaUrl?: string;
        mediaMimeType?: string;
    }) => api.post<{ data: Message }>("/messages", payload),

    editMessage: (id: string, body: string) =>
        api.patch<{ data: Message }>(`/messages/${id}`, { body }),

    deleteMessage: (id: string) => api.delete(`/messages/${id}`),
};
