import { Types } from "mongoose";

/* ─── Auth ──────────────────────────────────────────── */
export interface ITokenPayload {
    userId: string;
    iat?: number;
    exp?: number;
}

export interface IAuthTokens {
    accessToken: string;
    refreshToken: string;
}

/* ─── User ──────────────────────────────────────────── */
export type UserStatus = "online" | "offline" | "away";
export type PushPlatform = "ios" | "android";

export interface IUser {
    _id: Types.ObjectId;
    phoneNumber: string;
    username: string;
    displayName: string;
    about: string;
    profilePictureUrl: string | null;
    status: UserStatus;
    lastSeen: Date;
    passwordHash: string;
    refreshToken: string | null;
    e2eePublicKey: string | null;
    pushToken: string | null;
    pushPlatform: PushPlatform | null;
    createdAt: Date;
    updatedAt: Date;
}

/* ─── Conversation ──────────────────────────────────── */
export type MessageType = "text" | "image" | "video" | "audio" | "file";
export type MessageStatus = "sent" | "delivered" | "read";

export interface ILastMessage {
    text: string;
    senderId: Types.ObjectId;
    timestamp: Date;
}

export interface IConversation {
    _id: Types.ObjectId;
    isGroupChat: boolean;
    groupName?: string;
    groupAvatarUrl?: string;
    participants: Types.ObjectId[];
    admins?: Types.ObjectId[];
    lastMessage: ILastMessage | null;
    createdAt: Date;
    updatedAt: Date;
}

/* ─── Message ───────────────────────────────────────── */
export interface IMessageReaction {
    userId: Types.ObjectId;
    emoji: string;
}

export interface IMessageReplyTo {
    messageId: Types.ObjectId;
    body: string;
    senderName: string;
    messageType: MessageType;
}

export interface IMessage {
    _id: Types.ObjectId;
    conversationId: Types.ObjectId;
    senderId: Types.ObjectId;
    messageType: MessageType;
    body: string;
    mediaUrl: string | null;
    mediaMimeType?: string;
    mediaThumbnail?: string | null;
    status: MessageStatus;
    readBy: Types.ObjectId[];
    reactions: IMessageReaction[];
    replyTo: IMessageReplyTo | null;
    threadId: Types.ObjectId | null;
    threadCount: number;
    expiresAt: Date | null;
    isEncrypted: boolean;
    createdAt: Date;
    updatedAt: Date;
}

/* ─── Status / Stories ──────────────────────────────── */
export interface IStatus {
    _id: Types.ObjectId;
    userId: Types.ObjectId;
    mediaUrl: string;
    mediaType: "image" | "video" | "text";
    caption: string;
    bgColor: string | null;
    viewers: Types.ObjectId[];
    expiresAt: Date;
    createdAt: Date;
    updatedAt: Date;
}

/* ─── Socket Events ─────────────────────────────────── */
export interface ServerToClientEvents {
    receive_message: (message: IMessage) => void;
    message_status_update: (data: {
        messageId: string;
        status: MessageStatus;
        conversationId: string;
    }) => void;
    user_typing: (data: {
        userId: string;
        conversationId: string;
        isTyping: boolean;
    }) => void;
    user_online: (data: { userId: string; status: UserStatus }) => void;
    user_offline: (data: { userId: string; lastSeen: Date }) => void;
    new_conversation: (conversation: IConversation) => void;
    reaction_update: (data: {
        messageId: string;
        conversationId: string;
        reactions: IMessageReaction[];
    }) => void;
    thread_reply: (data: {
        parentMessageId: string;
        message: IMessage;
    }) => void;
    e2ee_key_exchange: (data: {
        fromUserId: string;
        publicKey: string;
    }) => void;
    error: (data: { message: string; code?: string }) => void;
}

export interface ClientToServerEvents {
    join_room: (conversationId: string) => void;
    leave_room: (conversationId: string) => void;
    send_message: (
        payload: {
            conversationId: string;
            messageType: MessageType;
            body: string;
            mediaUrl?: string;
            mediaMimeType?: string;
            replyTo?: {
                messageId: string;
                body: string;
                senderName: string;
                messageType: MessageType;
            };
            threadId?: string;
            expiresInSeconds?: number;
            isEncrypted?: boolean;
        },
        ack?: (response: { success: boolean; data?: unknown; error?: string }) => void
    ) => void;
    typing_indicator: (data: {
        conversationId: string;
        isTyping: boolean;
    }) => void;
    mark_read: (data: {
        conversationId: string;
        messageIds: string[];
    }) => void;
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
            messageType: MessageType;
            body: string;
            mediaUrl?: string;
            mediaMimeType?: string;
        },
        ack?: (response: { success: boolean; data?: unknown; error?: string }) => void
    ) => void;
    exchange_e2ee_keys: (data: {
        targetUserId: string;
        publicKey: string;
    }) => void;
}

/* ─── API Response ──────────────────────────────────── */
export interface ApiResponse<T = unknown> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
    meta?: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

/* ─── Express Augmentation ──────────────────────────── */
declare global {
    namespace Express {
        interface Request {
            userId?: string;
        }
    }
}
