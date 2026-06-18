import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import * as SecureStore from "expo-secure-store";
import { ApiResponse, AuthTokens } from "../types";

const API_BASE_URL =
    process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://localhost:3000";

/* ── Axios Instance ─────────────────────────────────── */
export const api = axios.create({
    baseURL: `${API_BASE_URL}/api/v1`,
    timeout: 15_000,
    headers: { "Content-Type": "application/json" },
});

/* ── Token Storage Keys ─────────────────────────────── */
const ACCESS_TOKEN_KEY = "chat_access_token";
const REFRESH_TOKEN_KEY = "chat_refresh_token";

/* ── Token Helpers ──────────────────────────────────── */
export async function getAccessToken(): Promise<string | null> {
    return SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
}

export async function getRefreshToken(): Promise<string | null> {
    return SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
}

export async function storeTokens(tokens: AuthTokens): Promise<void> {
    await Promise.all([
        SecureStore.setItemAsync(ACCESS_TOKEN_KEY, tokens.accessToken),
        SecureStore.setItemAsync(REFRESH_TOKEN_KEY, tokens.refreshToken),
    ]);
}

export async function clearTokens(): Promise<void> {
    await Promise.all([
        SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
        SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
    ]);
}

/* ── Request Interceptor: attach access token ─────── */
api.interceptors.request.use(
    async (config: InternalAxiosRequestConfig) => {
        const token = await getAccessToken();
        if (token && config.headers) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

/* ── Response Interceptor: auto-refresh on 401 ───── */
let isRefreshing = false;
let failedQueue: Array<{
    resolve: (token: string) => void;
    reject: (err: Error) => void;
}> = [];

function processQueue(error: Error | null, token: string | null) {
    failedQueue.forEach((prom) => {
        if (error || !token) {
            prom.reject(error ?? new Error("Token refresh failed"));
        } else {
            prom.resolve(token);
        }
    });
    failedQueue = [];
}

api.interceptors.response.use(
    (response) => response,
    async (error: AxiosError<ApiResponse>) => {
        const originalRequest = error.config as InternalAxiosRequestConfig & {
            _retry?: boolean;
        };

        // Only attempt refresh on 401 and if we haven't already retried
        if (error.response?.status !== 401 || originalRequest._retry) {
            return Promise.reject(error);
        }

        // If already refreshing, queue this request
        if (isRefreshing) {
            return new Promise((resolve, reject) => {
                failedQueue.push({
                    resolve: (token: string) => {
                        if (originalRequest.headers) {
                            originalRequest.headers.Authorization = `Bearer ${token}`;
                        }
                        resolve(api(originalRequest));
                    },
                    reject,
                });
            });
        }

        originalRequest._retry = true;
        isRefreshing = true;

        try {
            const refreshToken = await getRefreshToken();
            if (!refreshToken) {
                throw new Error("No refresh token available");
            }

            const { data } = await axios.post<
                ApiResponse<AuthTokens>
            >(`${API_BASE_URL}/api/v1/auth/refresh`, { refreshToken });

            if (!data.success || !data.data) {
                throw new Error(data.error ?? "Refresh failed");
            }

            await storeTokens(data.data);
            processQueue(null, data.data.accessToken);

            if (originalRequest.headers) {
                originalRequest.headers.Authorization = `Bearer ${data.data.accessToken}`;
            }

            return api(originalRequest);
        } catch (refreshError) {
            processQueue(
                refreshError instanceof Error
                    ? refreshError
                    : new Error("Refresh failed"),
                null
            );
            await clearTokens();
            return Promise.reject(refreshError);
        } finally {
            isRefreshing = false;
        }
    }
);

/* ── API Methods ────────────────────────────────────── */

// Auth
export const authApi = {
    register: (body: {
        phoneNumber: string;
        username: string;
        displayName: string;
        password: string;
    }) => api.post<ApiResponse>("/auth/register", body),

    login: (body: { identifier: string; password: string }) =>
        api.post<ApiResponse>("/auth/login", body),

    logout: () => api.post<ApiResponse>("/auth/logout"),
};

// Users
export const userApi = {
    getMe: () => api.get<ApiResponse>("/users/me"),

    updateProfile: (body: {
        displayName?: string;
        profilePictureUrl?: string | null;
    }) => api.patch<ApiResponse>("/users/me", body),

    getById: (id: string) => api.get<ApiResponse>(`/users/${id}`),

    search: (q: string, page = 1, limit = 20) =>
        api.get<ApiResponse>("/users/search", { params: { q, page, limit } }),
};

// Conversations
export const conversationApi = {
    getAll: (page = 1, limit = 20) =>
        api.get<ApiResponse>("/conversations", { params: { page, limit } }),

    getById: (id: string) => api.get<ApiResponse>(`/conversations/${id}`),

    create: (body: {
        participantIds: string[];
        isGroupChat?: boolean;
        groupName?: string;
    }) => api.post<ApiResponse>("/conversations", body),
};

// Messages
export const messageApi = {
    getByConversation: (
        conversationId: string,
        before?: string,
        limit = 50
    ) =>
        api.get<ApiResponse>("/messages", {
            params: { conversationId, before, limit },
        }),

    send: (body: {
        conversationId: string;
        messageType?: string;
        body?: string;
        mediaUrl?: string;
        mediaMimeType?: string;
    }) => api.post<ApiResponse>("/messages", body),
};

// Media
export const mediaApi = {
    getPresignedUrl: (type: string, mimeType: string) =>
        api.get<ApiResponse>("/media/presign", {
            params: { type, mimeType },
        }),
};

// Search
export const searchApi = {
    messages: (q: string, conversationId?: string, page = 1, limit = 20) =>
        api.get<ApiResponse>("/search", {
            params: { q, conversationId, page, limit },
        }),
};

// Threads
export const threadApi = {
    getReplies: (parentMessageId: string, before?: string, limit = 50) =>
        api.get<ApiResponse>("/threads", {
            params: { parentMessageId, before, limit },
        }),
};

// Media Gallery
export const galleryApi = {
    getMedia: (
        conversationId: string,
        messageType?: string,
        before?: string,
        limit = 30
    ) =>
        api.get<ApiResponse>("/gallery", {
            params: { conversationId, messageType, before, limit },
        }),
};

// Smart Replies
export const smartReplyApi = {
    getSuggestions: (conversationId: string, limit = 3) =>
        api.get<ApiResponse>("/smart-replies", {
            params: { conversationId, limit },
        }),
};

// E2EE
export const e2eeApi = {
    storePublicKey: (publicKey: string) =>
        api.post<ApiResponse>("/e2ee/keys", { publicKey }),

    getPublicKey: (userId: string) =>
        api.get<ApiResponse>(`/e2ee/keys/${userId}`),

    getConversationKeys: (conversationId: string) =>
        api.get<ApiResponse>(`/e2ee/keys/conversation/${conversationId}`),
};

// Push Notifications
export const pushApi = {
    register: (pushToken: string, platform: "ios" | "android") =>
        api.post<ApiResponse>("/push/register", { pushToken, platform }),

    unregister: () => api.delete<ApiResponse>("/push/unregister"),
};
