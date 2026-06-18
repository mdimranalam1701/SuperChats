import { create } from "zustand";
import { conversationApi } from "../api/client";
import { emitJoinRoom } from "../socket";
import type { Conversation } from "../types";

interface ConversationState {
    conversations: Conversation[];
    isLoading: boolean;
    hasMore: boolean;
    page: number;
    error: string | null;

    fetchConversations: (reset?: boolean) => Promise<void>;
    createConversation: (participantIds: string[], isGroupChat?: boolean, groupName?: string) => Promise<Conversation>;
    addOrUpdateConversation: (conversation: Conversation) => void;
    updateLastMessage: (conversationId: string, lastMessage: Conversation["lastMessage"]) => void;
    clearError: () => void;
}

export const useConversationStore = create<ConversationState>((set, get) => ({
    conversations: [],
    isLoading: false,
    hasMore: true,
    page: 1,
    error: null,

    fetchConversations: async (reset = false) => {
        const { isLoading, page, hasMore } = get();
        if (isLoading) return;
        if (!reset && !hasMore) return;

        const targetPage = reset ? 1 : page;
        set({ isLoading: true, error: null });

        try {
            const { data } = await conversationApi.getAll(targetPage, 20);
            if (!data.success) {
                throw new Error(data.error ?? "Failed to load conversations");
            }

            const fetched = (data.data ?? []) as Conversation[];
            const meta = data.meta;

            set((state) => ({
                conversations: reset
                    ? fetched
                    : [...state.conversations, ...fetched],
                page: targetPage + 1,
                hasMore: meta ? targetPage < meta.totalPages : fetched.length === 20,
                isLoading: false,
            }));

            // Auto-join socket rooms for all conversations
            fetched.forEach((conv) => emitJoinRoom(conv._id).catch(() => { }));
        } catch (err: any) {
            set({
                error:
                    err.response?.data?.error ?? err.message ?? "Failed to load",
                isLoading: false,
            });
        }
    },

    createConversation: async (participantIds, isGroupChat = false, groupName) => {
        set({ isLoading: true, error: null });
        try {
            const { data } = await conversationApi.create({
                participantIds,
                isGroupChat,
                groupName,
            });

            if (!data.success || !data.data) {
                throw new Error(data.error ?? "Failed to create conversation");
            }

            const conversation = data.data as Conversation;
            get().addOrUpdateConversation(conversation);
            await emitJoinRoom(conversation._id);

            set({ isLoading: false });
            return conversation;
        } catch (err: any) {
            set({
                error:
                    err.response?.data?.error ?? err.message ?? "Failed to create",
                isLoading: false,
            });
            throw err;
        }
    },

    addOrUpdateConversation: (conversation) => {
        set((state) => {
            const exists = state.conversations.find(
                (c) => c._id === conversation._id
            );
            if (exists) {
                return {
                    conversations: state.conversations.map((c) =>
                        c._id === conversation._id ? { ...c, ...conversation } : c
                    ),
                };
            }
            return { conversations: [conversation, ...state.conversations] };
        });
    },

    updateLastMessage: (conversationId, lastMessage) => {
        set((state) => {
            const updated = state.conversations.map((c) =>
                c._id === conversationId
                    ? { ...c, lastMessage, updatedAt: lastMessage?.timestamp ?? c.updatedAt }
                    : c
            );
            // Sort by most recent
            updated.sort(
                (a, b) =>
                    new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
            );
            return { conversations: updated };
        });
    },

    clearError: () => set({ error: null }),
}));
