import React, { useEffect } from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import AppNavigator from "./src/navigation/AppNavigator";
import { useAuthStore } from "./src/store/authStore";
import { useSocketListeners } from "./src/hooks/useSocketListeners";

/**
 * Root component — hydrates auth state, sets up socket listeners,
 * and renders the navigation tree.
 */
export default function App() {
    const { isAuthenticated, hydrate } = useAuthStore();

    /* ── Hydrate tokens on mount ──────────────────── */
    useEffect(() => {
        hydrate();
    }, []);

    /* ── Wire up socket event listeners when authenticated ── */
    if (isAuthenticated) {
        // eslint-disable-next-line react-hooks/rules-of-hooks
        useSocketListeners();
    }

    return (
        <SafeAreaProvider>
            <StatusBar style="dark" />
            <AppNavigator />
        </SafeAreaProvider>
    );
}
