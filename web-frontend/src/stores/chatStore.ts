import { create } from "zustand";
import {
    Conversation,
    conversationsApi,
} from "../api/conversations";
import { getSocket } from "../services/socket";
import { Message } from "../api/messages";

interface ChatState {
    conversations: Conversation[];
    activeConversationId: string | null;
    activeConversation: Conversation | null;
    isLoading: boolean;
    typingUsers: Record<string, string[]>; // conversationId → userId[]

    fetchConversations: () => Promise<void>;
    setActiveConversation: (id: string | null) => void;
    createConversation: (payload: {
        participantIds: string[];
        isGroupChat?: boolean;
        groupName?: string;
    }) => Promise<Conversation>;
    addMessageToConversation: (message: Message) => void;
    updateConversationLastMessage: (
        conversationId: string,
        lastMessage: { text: string; senderId: string; timestamp: string }
    ) => void;
    setTypingUser: (
        conversationId: string,
        userId: string,
        isTyping: boolean
    ) => void;
    updateMessageStatus: (
        conversationId: string,
        messageId: string,
        status: string
    ) => void;
    updateReactions: (
        conversationId: string,
        messageId: string,
        reactions: { userId: string; emoji: string }[]
    ) => void;
    incrementThreadCount: (conversationId: string, parentMessageId: string) => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
    conversations: [],
    activeConversationId: null,
    activeConversation: null,
    isLoading: false,
    typingUsers: {},

    fetchConversations: async () => {
        set({ isLoading: true });
        try {
            const { data } = await conversationsApi.getConversations(1, 50);
            set({ conversations: data.data, isLoading: false });
        } catch {
            set({ isLoading: false });
        }
    },

    setActiveConversation: (id) => {
        const conv = get().conversations.find((c) => c._id === id) || null;
        set({ activeConversationId: id, activeConversation: conv });
        // Join socket room
        if (id) {
            getSocket()?.emit("join_room", id);
        }
    },

    createConversation: async (payload) => {
        const { data } = await conversationsApi.createConversation(payload);
        const conv = data.data;
        set((state) => ({
            conversations: [conv, ...state.conversations],
        }));
        return conv;
    },

    addMessageToConversation: (message) => {
        const convId =
            typeof message.conversationId === "string"
                ? message.conversationId
                : (message.conversationId as any)._id;

        set((state) => ({
            conversations: state.conversations.map((c) =>
                c._id === convId
                    ? {
                        ...c,
                        lastMessage: {
                            text:
                                message.body?.slice(0, 100) ||
                                (message.mediaUrl ? "[Media]" : ""),
                            senderId:
                                typeof message.senderId === "string"
                                    ? message.senderId
                                    : message.senderId._id,
                            timestamp: message.createdAt,
                        },
                        updatedAt: message.createdAt,
                    }
                    : c
            ),
        }));
    },

    updateConversationLastMessage: (conversationId, lastMessage) => {
        set((state) => ({
            conversations: state.conversations.map((c) =>
                c._id === conversationId
                    ? { ...c, lastMessage, updatedAt: lastMessage.timestamp }
                    : c
            ),
        }));
    },

    setTypingUser: (conversationId, userId, isTyping) => {
        set((state) => {
            const current = state.typingUsers[conversationId] || [];
            const updated = isTyping
                ? [...new Set([...current, userId])]
                : current.filter((id) => id !== userId);
            return {
                typingUsers: { ...state.typingUsers, [conversationId]: updated },
            };
        });
    },

    updateMessageStatus: (_conversationId, _messageId, _status) => {
        // This is handled by the messagesStore
    },

    updateReactions: (_conversationId, _messageId, _reactions) => {
        // This is handled by the messagesStore
    },

    incrementThreadCount: (_conversationId, _parentMessageId) => {
        // This is handled by the messagesStore
    },
}));
