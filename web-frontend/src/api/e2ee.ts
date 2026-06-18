import api from "./axios";

export interface E2EEPublicKey {
    userId: string;
    publicKey: string | null;
    username: string;
    displayName: string;
}

export const e2eeApi = {
    storePublicKey: (publicKey: string) =>
        api.post("/e2ee/keys", { publicKey }),

    getPublicKey: (userId: string) =>
        api.get<{ data: E2EEPublicKey }>(`/e2ee/keys/${userId}`),

    getConversationKeys: (conversationId: string) =>
        api.get<{ data: E2EEPublicKey[] }>(
            `/e2ee/keys/conversation/${conversationId}`
        ),
};
