import { create } from "zustand";
import { User, authApi, RegisterPayload, LoginPayload } from "../api/auth";
import { connectSocket, disconnectSocket } from "../services/socket";

interface AuthState {
    user: User | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    error: string | null;

    register: (payload: RegisterPayload) => Promise<void>;
    login: (payload: LoginPayload) => Promise<void>;
    logout: () => Promise<void>;
    loadUser: () => Promise<void>;
    updateUser: (user: User) => void;
    clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
    user: null,
    isAuthenticated: !!localStorage.getItem("accessToken"),
    isLoading: false,
    error: null,

    register: async (payload) => {
        set({ isLoading: true, error: null });
        try {
            const { data } = await authApi.register(payload);
            const { user, accessToken, refreshToken } = data.data;
            localStorage.setItem("accessToken", accessToken);
            localStorage.setItem("refreshToken", refreshToken);
            connectSocket(accessToken);
            set({ user, isAuthenticated: true, isLoading: false });
        } catch (err: any) {
            const msg =
                err.response?.data?.error || err.message || "Registration failed";
            set({ error: msg, isLoading: false });
            throw err;
        }
    },

    login: async (payload) => {
        set({ isLoading: true, error: null });
        try {
            const { data } = await authApi.login(payload);
            const { user, accessToken, refreshToken } = data.data;
            localStorage.setItem("accessToken", accessToken);
            localStorage.setItem("refreshToken", refreshToken);
            connectSocket(accessToken);
            set({ user, isAuthenticated: true, isLoading: false });
        } catch (err: any) {
            const msg =
                err.response?.data?.error || err.message || "Login failed";
            set({ error: msg, isLoading: false });
            throw err;
        }
    },

    logout: async () => {
        try {
            await authApi.logout();
        } catch {
            /* ignore */
        }
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        disconnectSocket();
        set({ user: null, isAuthenticated: false });
    },

    loadUser: async () => {
        const token = localStorage.getItem("accessToken");
        if (!token) {
            set({ isAuthenticated: false });
            return;
        }
        set({ isLoading: true });
        try {
            connectSocket(token);
            const { data } = await usersApi.getMe();
            set({ user: data.data, isAuthenticated: true, isLoading: false });
        } catch {
            localStorage.removeItem("accessToken");
            localStorage.removeItem("refreshToken");
            set({ user: null, isAuthenticated: false, isLoading: false });
        }
    },

    updateUser: (user) => set({ user }),
    clearError: () => set({ error: null }),
}));

/* Import here to avoid circular dependency */
import { usersApi } from "../api/users";
