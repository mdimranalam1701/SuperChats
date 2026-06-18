import api from "./axios";
import { User } from "./auth";

export interface PaginatedResponse<T> {
    data: T[];
    meta: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    };
}

export const usersApi = {
    getMe: () => api.get<{ data: User }>("/users/me"),

    updateProfile: (updates: {
        displayName?: string;
        about?: string;
        profilePictureUrl?: string | null;
        status?: "online" | "offline" | "away";
    }) => api.patch<{ data: User }>("/users/me", updates),

    getUserById: (id: string) => api.get<{ data: User }>(`/users/${id}`),

    searchUsers: (q: string, page = 1, limit = 20) =>
        api.get<PaginatedResponse<User>>("/users/search", {
            params: { q, page, limit },
        }),
};
