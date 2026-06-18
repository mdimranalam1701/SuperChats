/**
 * Push notification registration and handling.
 *
 * Uses expo-notifications for cross-platform push support.
 * Integrates with FCM (Android) and APNs (iOS).
 */

import { Platform } from "react-native";
import { pushApi } from "../api/client";

/**
 * Register for push notifications and send the token to the backend.
 *
 * In production, use expo-notifications:
 *
 * import * as Notifications from "expo-notifications";
 * import * as Device from "expo-device";
 *
 * async function registerForPushNotifications() {
 *     if (!Device.isDevice) {
 *         Alert.alert("Push notifications require a physical device");
 *         return;
 *     }
 *
 *     const { status: existingStatus } = await Notifications.getPermissionsAsync();
 *     let finalStatus = existingStatus;
 *
 *     if (existingStatus !== "granted") {
 *         const { status } = await Notifications.requestPermissionsAsync();
 *         finalStatus = status;
 *     }
 *
 *     if (finalStatus !== "granted") {
 *         Alert.alert("Push notification permission denied");
 *         return;
 *     }
 *
 *     const token = await Notifications.getExpoPushTokenAsync({
 *         projectId: "your-project-id",
 *     });
 *
 *     const platform = Platform.OS as "ios" | "android";
 *     await pushApi.register(token.data, platform);
 * }
 */
export async function registerForPushNotifications(): Promise<void> {
    try {
        // Placeholder — in production, use the expo-notifications flow above
        const platform = Platform.OS as "ios" | "android";

        if (platform !== "ios" && platform !== "android") {
            console.log("[PUSH] Skipping — not on mobile device");
            return;
        }

        // Simulate token registration
        const mockToken = `expo_push_${Date.now()}`;
        await pushApi.register(mockToken, platform);
        console.log("[PUSH] Registered push token for", platform);
    } catch (err) {
        console.error("[PUSH] Failed to register:", err);
    }
}

/**
 * Unregister push token (on logout).
 */
export async function unregisterPushNotifications(): Promise<void> {
    try {
        await pushApi.unregister();
        console.log("[PUSH] Unregistered push token");
    } catch (err) {
        console.error("[PUSH] Failed to unregister:", err);
    }
}
