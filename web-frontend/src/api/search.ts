import api from "./axios";
import { Message } from "./messages";

export interface PaginatedMessages {
    data: Message[];
    meta: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    };
}

export const searchApi = {
    searchMessages: (q: string, conversationId?: string, page = 1, limit = 20) =>
        api.get<PaginatedMessages>("/search", {
            params: { q, conversationId, page, limit },
        }),

    getThreadMessages: (parentMessageId: string, before?: string, limit = 50) =>
        api.get<{ data: Message[] }>("/threads", {
            params: { parentMessageId, before, limit },
        }),

    getMediaGallery: (
        conversationId: string,
        messageType?: "image" | "video" | "audio" | "file",
        before?: string,
        limit = 30
    ) =>
        api.get<{ data: { media: Message[]; hasMore: boolean } }>("/gallery", {
            params: { conversationId, messageType, before, limit },
        }),
};
