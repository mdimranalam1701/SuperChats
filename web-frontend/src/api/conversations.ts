import api from "./axios";
import { User } from "./auth";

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
    disappearingMessageExpiry?: number;
    createdAt: string;
    updatedAt: string;
}

export interface PaginatedResponse<T> {
    data: T[];
    meta: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    };
}

export const conversationsApi = {
    getConversations: (page = 1, limit = 20) =>
        api.get<PaginatedResponse<Conversation>>("/conversations", {
            params: { page, limit },
        }),

    createConversation: (payload: {
        participantIds: string[];
        isGroupChat?: boolean;
        groupName?: string;
    }) => api.post<{ data: Conversation }>("/conversations", payload),

    getConversationById: (id: string) =>
        api.get<{ data: Conversation }>(`/conversations/${id}`),

    updateConversation: (
        id: string,
        updates: {
            groupName?: string;
            groupAvatarUrl?: string | null;
            disappearingMessageExpiry?: number;
        }
    ) => api.patch<{ data: Conversation }>(`/conversations/${id}`, updates),

    addParticipants: (id: string, participantIds: string[]) =>
        api.post<{ data: Conversation }>(`/conversations/${id}/participants`, {
            participantIds,
        }),

    removeParticipant: (id: string, userId: string) =>
        api.delete<{ data: Conversation }>(
            `/conversations/${id}/participants/${userId}`
        ),
};
