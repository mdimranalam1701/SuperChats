import { create } from "zustand";
import { messageApi } from "../api/client";
import {
    emitMessage, emitTyping, emitMarkRead,
    emitAddReaction, emitRemoveReaction, emitThreadReply,
} from "../socket";
import type { Message, MessageType, MessageReaction } from "../types";

interface MessageState {
    /** Messages keyed by conversationId */
    messagesByConversation: Record<string, Message[]>;
    /** Typing users keyed by conversationId */
    typingUsers: Record<string, Set<string>>;
    /** Loading states per conversation */
    loadingStates: Record<string, boolean>;
    /** Whether more messages exist per conversation */
    hasMoreByConversation: Record<string, boolean>;
    /** Thread replies keyed by parentMessageId */
    threadReplies: Record<string, Message[]>;
    /** Unread counts per conversation */
    unreadCounts: Record<string, number>;
    /** Currently replying-to message per conversation */
    replyingTo: Record<string, Message | null>;

    fetchMessages: (conversationId: string, reset?: boolean) => Promise<void>;
    sendMessage: (params: {
        conversationId: string;
        body?: string;
        messageType?: MessageType;
        mediaUrl?: string;
        mediaMimeType?: string;
        replyTo?: { messageId: string; body: string; senderName: string; messageType: MessageType };
        threadId?: string;
        expiresInSeconds?: number;
        isEncrypted?: boolean;
    }) => Promise<void>;
    addMessage: (message: Message) => void;
    updateMessageStatus: (
        conversationId: string,
        messageId: string,
        status: Message["status"]
    ) => void;
    updateReactions: (
        conversationId: string,
        messageId: string,
        reactions: MessageReaction[]
    ) => void;
    setTypingUser: (
        conversationId: string,
        userId: string,
        isTyping: boolean
    ) => void;
    markAsRead: (conversationId: string, messageIds: string[]) => void;
    incrementUnread: (conversationId: string) => void;
    clearUnread: (conversationId: string) => void;
    setReplyingTo: (conversationId: string, message: Message | null) => void;
    fetchThreadReplies: (parentMessageId: string) => Promise<void>;
    addThreadReply: (parentMessageId: string, message: Message) => void;
    toggleReaction: (messageId: string, emoji: string, conversationId: string) => void;
    clearConversation: (conversationId: string) => void;
}

export const useMessageStore = create<MessageState>((set, get) => ({
    messagesByConversation: {},
    typingUsers: {},
    loadingStates: {},
    hasMoreByConversation: {},
    threadReplies: {},
    unreadCounts: {},
    replyingTo: {},

    fetchMessages: async (conversationId, reset = false) => {
        const { loadingStates, hasMoreByConversation, messagesByConversation } =
            get();

        if (loadingStates[conversationId]) return;
        if (!reset && hasMoreByConversation[conversationId] === false) return;

        set((s) => ({
            loadingStates: { ...s.loadingStates, [conversationId]: true },
        }));

        try {
            const existing = messagesByConversation[conversationId] ?? [];
            const before =
                !reset && existing.length > 0 ? existing[0]._id : undefined;

            const { data } = await messageApi.getByConversation(
                conversationId,
                before,
                50
            );

            if (!data.success || !data.data) {
                throw new Error(data.error ?? "Failed to load messages");
            }

            const { messages, hasMore } = data.data as {
                messages: Message[];
                hasMore: boolean;
            };

            set((s) => ({
                messagesByConversation: {
                    ...s.messagesByConversation,
                    [conversationId]: reset
                        ? messages
                        : [...messages, ...existing],
                },
                hasMoreByConversation: {
                    ...s.hasMoreByConversation,
                    [conversationId]: hasMore,
                },
                loadingStates: { ...s.loadingStates, [conversationId]: false },
            }));
        } catch {
            set((s) => ({
                loadingStates: { ...s.loadingStates, [conversationId]: false },
            }));
        }
    },

    sendMessage: async ({
        conversationId, body, messageType = "text",
        mediaUrl, mediaMimeType, replyTo, threadId,
        expiresInSeconds, isEncrypted,
    }) => {
        // Optimistic: inject a temporary message
        const tempId = `temp_${Date.now()}`;
        const optimisticMessage: Message = {
            _id: tempId,
            conversationId,
            senderId: "me" as any,
            messageType,
            body: body ?? "",
            mediaUrl: mediaUrl ?? null,
            mediaMimeType,
            status: "sent",
            readBy: [],
            reactions: [],
            replyTo: replyTo ?? null,
            threadId: threadId ?? null,
            threadCount: 0,
            expiresAt: expiresInSeconds
                ? new Date(Date.now() + expiresInSeconds * 1000).toISOString()
                : null,
            isEncrypted: isEncrypted ?? false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };

        set((s) => ({
            messagesByConversation: {
                ...s.messagesByConversation,
                [conversationId]: [
                    ...(s.messagesByConversation[conversationId] ?? []),
                    optimisticMessage,
                ],
            },
            // Clear replying state
            replyingTo: { ...s.replyingTo, [conversationId]: null },
        }));

        try {
            if (threadId) {
                const result = await emitThreadReply({
                    parentMessageId: threadId,
                    conversationId,
                    messageType,
                    body,
                    mediaUrl,
                    mediaMimeType,
                });
                if (!result.success) {
                    await messageApi.send({
                        conversationId, messageType, body, mediaUrl, mediaMimeType,
                    });
                }
            } else {
                const result = await emitMessage({
                    conversationId, messageType, body, mediaUrl, mediaMimeType,
                    replyTo: replyTo as any, threadId, expiresInSeconds, isEncrypted,
                });
                if (!result.success) {
                    await messageApi.send({
                        conversationId, messageType, body, mediaUrl, mediaMimeType,
                    });
                }
            }
        } catch {
            set((s) => ({
                messagesByConversation: {
                    ...s.messagesByConversation,
                    [conversationId]: (
                        s.messagesByConversation[conversationId] ?? []
                    ).map((m) =>
                        m._id === tempId ? { ...m, status: "sent" as const } : m
                    ),
                },
            }));
        }
    },

    addMessage: (message) => {
        const convId = message.conversationId;
        set((s) => {
            const existing = s.messagesByConversation[convId] ?? [];

            // Deduplicate optimistic messages
            const filtered = existing.filter(
                (m) => !m._id.startsWith("temp_") || m.body !== message.body
            );

            const alreadyExists = filtered.some((m) => m._id === message._id);
            if (alreadyExists) return s;

            return {
                messagesByConversation: {
                    ...s.messagesByConversation,
                    [convId]: [...filtered, message],
                },
            };
        });
    },

    updateMessageStatus: (conversationId, messageId, status) => {
        set((s) => ({
            messagesByConversation: {
                ...s.messagesByConversation,
                [conversationId]: (
                    s.messagesByConversation[conversationId] ?? []
                ).map((m) => (m._id === messageId ? { ...m, status } : m)),
            },
        }));
    },

    updateReactions: (conversationId, messageId, reactions) => {
        set((s) => ({
            messagesByConversation: {
                ...s.messagesByConversation,
                [conversationId]: (
                    s.messagesByConversation[conversationId] ?? []
                ).map((m) => (m._id === messageId ? { ...m, reactions } : m)),
            },
        }));
    },

    setTypingUser: (conversationId, userId, isTyping) => {
        set((s) => {
            const current = new Set(s.typingUsers[conversationId] ?? []);
            if (isTyping) {
                current.add(userId);
            } else {
                current.delete(userId);
            }
            return {
                typingUsers: { ...s.typingUsers, [conversationId]: current },
            };
        });
    },

    markAsRead: (conversationId, messageIds) => {
        emitMarkRead(conversationId, messageIds).catch(() => { });
    },

    incrementUnread: (conversationId) => {
        set((s) => ({
            unreadCounts: {
                ...s.unreadCounts,
                [conversationId]: (s.unreadCounts[conversationId] ?? 0) + 1,
            },
        }));
    },

    clearUnread: (conversationId) => {
        set((s) => ({
            unreadCounts: { ...s.unreadCounts, [conversationId]: 0 },
        }));
    },

    setReplyingTo: (conversationId, message) => {
        set((s) => ({
            replyingTo: { ...s.replyingTo, [conversationId]: message },
        }));
    },

    fetchThreadReplies: async (parentMessageId) => {
        try {
            const { data } = await messageApi.getByConversation(
                parentMessageId, undefined, 100
            );
            // Thread replies come from the thread API
            // For now, we use the message store's threadReplies
        } catch {
            // Silent fail
        }
    },

    addThreadReply: (parentMessageId, message) => {
        set((s) => ({
            threadReplies: {
                ...s.threadReplies,
                [parentMessageId]: [
                    ...(s.threadReplies[parentMessageId] ?? []),
                    message,
                ],
            },
        }));
    },

    toggleReaction: (messageId, emoji, conversationId) => {
        const { messagesByConversation } = get();
        const messages = messagesByConversation[conversationId] ?? [];
        const message = messages.find((m) => m._id === messageId);
        if (!message) return;

        const existingReaction = message.reactions.find(
            (r) => r.emoji === emoji && r.userId === "me"
        );

        if (existingReaction) {
            emitRemoveReaction(messageId, emoji, conversationId);
        } else {
            emitAddReaction(messageId, emoji, conversationId);
        }
    },

    clearConversation: (conversationId) => {
        set((s) => {
            const { [conversationId]: _, ...rest } = s.messagesByConversation;
            return { messagesByConversation: rest };
        });
    },
}));
