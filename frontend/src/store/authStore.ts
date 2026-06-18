import { create } from "zustand";
import { authApi, userApi, storeTokens, clearTokens } from "../api/client";
import type { User, AuthTokens } from "../types";
import { getSocket, disconnectSocket } from "../socket";
import { registerForPushNotifications, unregisterPushNotifications } from "../utils/pushNotifications";
import { generateKeyPair, clearKeys } from "../utils/e2ee";

interface AuthState {
    user: User | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    error: string | null;

    login: (identifier: string, password: string) => Promise<void>;
    register: (data: {
        phoneNumber: string;
        username: string;
        displayName: string;
        password: string;
    }) => Promise<void>;
    logout: () => Promise<void>;
    fetchProfile: () => Promise<void>;
    updateProfile: (data: {
        displayName?: string;
        profilePictureUrl?: string | null;
    }) => Promise<void>;
    clearError: () => void;
    hydrate: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
    user: null,
    isAuthenticated: false,
    isLoading: false,
    error: null,

    login: async (identifier, password) => {
        set({ isLoading: true, error: null });
        try {
            const { data } = await authApi.login({ identifier, password });
            if (!data.success || !data.data) {
                throw new Error(data.error ?? "Login failed");
            }

            const { user, accessToken, refreshToken } = data.data as {
                user: User;
                accessToken: string;
                refreshToken: string;
            };

            await storeTokens({ accessToken, refreshToken });
            await getSocket(); // Connect socket immediately

            // Register push notifications and E2EE keys
            registerForPushNotifications().catch(() => { });
            generateKeyPair().catch(() => { });

            set({ user, isAuthenticated: true, isLoading: false });
        } catch (err: any) {
            set({
                error: err.response?.data?.error ?? err.message ?? "Login failed",
                isLoading: false,
            });
            throw err;
        }
    },

    register: async (data) => {
        set({ isLoading: true, error: null });
        try {
            const res = await authApi.register(data);
            if (!res.data.success || !res.data.data) {
                throw new Error(res.data.error ?? "Registration failed");
            }

            const { user, accessToken, refreshToken } = res.data.data as {
                user: User;
                accessToken: string;
                refreshToken: string;
            };

            await storeTokens({ accessToken, refreshToken });
            await getSocket();

            // Register push notifications and E2EE keys
            registerForPushNotifications().catch(() => { });
            generateKeyPair().catch(() => { });

            set({ user, isAuthenticated: true, isLoading: false });
        } catch (err: any) {
            set({
                error:
                    err.response?.data?.error ?? err.message ?? "Registration failed",
                isLoading: false,
            });
            throw err;
        }
    },

    logout: async () => {
        try {
            await authApi.logout().catch(() => { }); // Best effort
            await unregisterPushNotifications().catch(() => { });
            await clearKeys().catch(() => { });
        } finally {
            disconnectSocket();
            await clearTokens();
            set({ user: null, isAuthenticated: false, error: null });
        }
    },

    fetchProfile: async () => {
        try {
            const { data } = await userApi.getMe();
            if (data.success && data.data) {
                set({ user: data.data as User, isAuthenticated: true });
            }
        } catch {
            // Token might be invalid — logout silently
            get().logout();
        }
    },

    updateProfile: async (updates) => {
        set({ isLoading: true, error: null });
        try {
            const { data } = await userApi.updateProfile(updates);
            if (data.success && data.data) {
                set({ user: data.data as User, isLoading: false });
            }
        } catch (err: any) {
            set({
                error:
                    err.response?.data?.error ?? err.message ?? "Update failed",
                isLoading: false,
            });
            throw err;
        }
    },

    clearError: () => set({ error: null }),

    /**
     * Hydrate auth state from stored tokens on app launch.
     */
    hydrate: async () => {
        set({ isLoading: true });
        try {
            const { getAccessToken } = await import("../api/client");
            const token = await getAccessToken();
            if (token) {
                await get().fetchProfile();
                await getSocket();
            }
        } catch {
            // Silent fail — user stays logged out
        } finally {
            set({ isLoading: false });
        }
    },
}));
