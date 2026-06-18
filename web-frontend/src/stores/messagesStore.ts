import { create } from "zustand";
import { Message, messagesApi } from "../api/messages";

interface MessagesState {
    messagesByConversation: Record<string, Message[]>;
    hasMoreByConversation: Record<string, boolean>;
    isLoading: Record<string, boolean>;
    replyingTo: Message | null;
    threadParent: Message | null;
    smartReplies: string[];

    fetchMessages: (
        conversationId: string,
        before?: string
    ) => Promise<void>;
    addMessage: (message: Message) => void;
    addThreadReply: (parentMessageId: string, message: Message) => void;
    updateMessageStatus: (
        messageId: string,
        status: string,
        conversationId: string
    ) => void;
    updateReactions: (
        messageId: string,
        reactions: { userId: string; emoji: string }[],
        conversationId: string
    ) => void;
    incrementThreadCount: (messageId: string, conversationId: string) => void;
    setReplyingTo: (message: Message | null) => void;
    setThreadParent: (message: Message | null) => void;
    setSmartReplies: (replies: string[]) => void;
    clearMessages: (conversationId: string) => void;
}

export const useMessagesStore = create<MessagesState>((set, get) => ({
    messagesByConversation: {},
    hasMoreByConversation: {},
    isLoading: {},
    replyingTo: null,
    threadParent: null,
    smartReplies: [],

    fetchMessages: async (conversationId, before) => {
        set((state) => ({
            isLoading: { ...state.isLoading, [conversationId]: true },
        }));
        try {
            const { data } = await messagesApi.getMessages(
                conversationId,
                before,
                50
            );
            const { messages, hasMore } = data.data;
            set((state) => {
                const existing = before
                    ? state.messagesByConversation[conversationId] || []
                    : [];
                return {
                    messagesByConversation: {
                        ...state.messagesByConversation,
                        [conversationId]: [...messages, ...existing],
                    },
                    hasMoreByConversation: {
                        ...state.hasMoreByConversation,
                        [conversationId]: hasMore,
                    },
                    isLoading: { ...state.isLoading, [conversationId]: false },
                };
            });
        } catch {
            set((state) => ({
                isLoading: { ...state.isLoading, [conversationId]: false },
            }));
        }
    },

    addMessage: (message) => {
        const convId =
            typeof message.conversationId === "string"
                ? message.conversationId
                : (message.conversationId as any)._id;

        set((state) => {
            const existing = state.messagesByConversation[convId] || [];
            // Avoid duplicates
            if (existing.some((m) => m._id === message._id)) return state;
            return {
                messagesByConversation: {
                    ...state.messagesByConversation,
                    [convId]: [...existing, message],
                },
            };
        });
    },

    addThreadReply: (parentMessageId, message) => {
        // Update thread count on parent
        set((state) => {
            const convId =
                typeof message.conversationId === "string"
                    ? message.conversationId
                    : (message.conversationId as any)._id;
            const existing = state.messagesByConversation[convId] || [];
            return {
                messagesByConversation: {
                    ...state.messagesByConversation,
                    [convId]: existing.map((m) =>
                        m._id === parentMessageId
                            ? { ...m, threadCount: (m.threadCount || 0) + 1 }
                            : m
                    ),
                },
            };
        });
    },

    updateMessageStatus: (messageId, status, conversationId) => {
        set((state) => {
            const existing = state.messagesByConversation[conversationId] || [];
            return {
                messagesByConversation: {
                    ...state.messagesByConversation,
                    [conversationId]: existing.map((m) =>
                        m._id === messageId
                            ? { ...m, status: status as Message["status"] }
                            : m
                    ),
                },
            };
        });
    },

    updateReactions: (messageId, reactions, conversationId) => {
        set((state) => {
            const existing = state.messagesByConversation[conversationId] || [];
            return {
                messagesByConversation: {
                    ...state.messagesByConversation,
                    [conversationId]: existing.map((m) =>
                        m._id === messageId ? { ...m, reactions } : m
                    ),
                },
            };
        });
    },

    incrementThreadCount: (messageId, conversationId) => {
        set((state) => {
            const existing = state.messagesByConversation[conversationId] || [];
            return {
                messagesByConversation: {
                    ...state.messagesByConversation,
                    [conversationId]: existing.map((m) =>
                        m._id === messageId
                            ? { ...m, threadCount: (m.threadCount || 0) + 1 }
                            : m
                    ),
                },
            };
        });
    },

    setReplyingTo: (message) => set({ replyingTo: message }),
    setThreadParent: (message) => set({ threadParent: message }),
    setSmartReplies: (replies) => set({ smartReplies: replies }),

    clearMessages: (conversationId) => {
        set((state) => {
            const copy = { ...state.messagesByConversation };
            delete copy[conversationId];
            return { messagesByConversation: copy };
        });
    },
}));
