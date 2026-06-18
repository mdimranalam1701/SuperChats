/**
 * Shared frontend types — mirrors backend types with client-side additions.
 */

/* ─── API ───────────────────────────────────────────── */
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

/* ─── Auth ──────────────────────────────────────────── */
export interface AuthTokens {
    accessToken: string;
    refreshToken: string;
}

export interface LoginRequest {
    identifier: string; // phone or username
    password: string;
}

export interface RegisterRequest {
    phoneNumber: string;
    username: string;
    displayName: string;
    password: string;
}

/* ─── User ──────────────────────────────────────────── */
export type UserStatus = "online" | "offline" | "away";

export interface User {
    _id: string;
    phoneNumber: string;
    username: string;
    displayName: string;
    profilePictureUrl: string | null;
    status: UserStatus;
    lastSeen: string;
    createdAt: string;
    updatedAt: string;
}

/* ─── Conversation ──────────────────────────────────── */
export interface LastMessage {
    text: string;
    senderId: string;
    timestamp: string;
}

export interface Conversation {
    _id: string;
    isGroupChat: boolean;
    groupName?: string;
    groupAvatarUrl?: string;
    participants: User[];
    admins?: string[];
    lastMessage: LastMessage | null;
    createdAt: string;
    updatedAt: string;
}

/* ─── Message ───────────────────────────────────────── */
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
    senderId: string | User; // Populated or raw ID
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

/* ─── Socket Events ─────────────────────────────────── */
export interface ServerToClientEvents {
    receive_message: (message: Message) => void;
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
    new_conversation: (conversation: Conversation) => void;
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
    error: (data: { message: string; code?: string }) => void;
}

export interface ClientToServerEvents {
    join_room: (conversationId: string) => void;
    leave_room: (conversationId: string) => void;
    send_message: (payload: {
        conversationId: string;
        messageType: MessageType;
        body: string;
        mediaUrl?: string;
        mediaMimeType?: string;
        replyTo?: MessageReplyTo;
        threadId?: string;
        expiresInSeconds?: number;
        isEncrypted?: boolean;
    }) => void;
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
    send_thread_reply: (payload: {
        parentMessageId: string;
        conversationId: string;
        messageType: MessageType;
        body: string;
        mediaUrl?: string;
        mediaMimeType?: string;
    }) => void;
    exchange_e2ee_keys: (data: {
        targetUserId: string;
        publicKey: string;
    }) => void;
}

/* ─── Navigation ────────────────────────────────────── */
export type RootStackParamList = {
    "(auth)": undefined;
    "(tabs)": undefined;
    "chat/[id]": { id: string; name: string };
    "conversation/new": undefined;
    "profile/[id]": { id: string };
    "search": { conversationId?: string };
    "thread": { parentMessageId: string; conversationId: string };
    "media-gallery": { conversationId: string };
};

export type AuthStackParamList = {
    login: undefined;
    register: undefined;
};

export type TabParamList = {
    chats: undefined;
    status: undefined;
    settings: undefined;
};
