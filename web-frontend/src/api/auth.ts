import api from "./axios";

export interface RegisterPayload {
    phoneNumber: string;
    username: string;
    displayName: string;
    password: string;
}

export interface LoginPayload {
    identifier: string;
    password: string;
}

export interface AuthResponse {
    user: User;
    accessToken: string;
    refreshToken: string;
}

export interface User {
    _id: string;
    phoneNumber: string;
    username: string;
    displayName: string;
    about: string;
    profilePictureUrl: string | null;
    status: "online" | "offline" | "away";
    lastSeen: string;
    e2eePublicKey: string | null;
    createdAt: string;
    updatedAt: string;
}

export const authApi = {
    register: (payload: RegisterPayload) =>
        api.post<{ data: AuthResponse }>("/auth/register", payload),

    login: (payload: LoginPayload) =>
        api.post<{ data: AuthResponse }>("/auth/login", payload),

    refresh: (refreshToken: string) =>
        api.post<{ data: { accessToken: string; refreshToken: string } }>(
            "/auth/refresh",
            { refreshToken }
        ),

    logout: () => api.post("/auth/logout"),
};
