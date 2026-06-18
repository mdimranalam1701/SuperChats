import api from "./axios";

export interface SmartRepliesResponse {
    suggestions: string[];
}

export const smartReplyApi = {
    getSmartReplies: (conversationId: string, limit = 3) =>
        api.get<{ data: SmartRepliesResponse }>("/smart-replies", {
            params: { conversationId, limit },
        }),
};
