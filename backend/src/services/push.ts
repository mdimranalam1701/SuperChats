import { User } from "../models/User.js";

/**
 * Push notification service.
 * Supports Firebase Cloud Messaging (FCM) for Android and
 * Apple Push Notification Service (APNs) for iOS.
 *
 * In production, replace the stub with `firebase-admin` SDK
 * or a service like OneSignal / Expo Push Notifications.
 */

interface PushPayload {
    title: string;
    body: string;
    data?: Record<string, string>;
}

/**
 * Send push notification to a specific user.
 * Silently fails if user has no push token registered.
 */
export async function sendPushNotification(
    userId: string,
    title: string,
    body: string,
    data?: Record<string, string>
): Promise<void> {
    try {
        const user = await User.findById(userId).select("+pushToken +pushPlatform");
        if (!user?.pushToken || !user?.pushPlatform) return;

        const payload: PushPayload = { title, body, data };

        // ── Production: use firebase-admin SDK ────────
        // const message = {
        //     token: user.pushToken,
        //     notification: { title, body },
        //     data,
        //     android: { priority: "high" as const },
        //     apns: { payload: { aps: { "content-available": 1 } } },
        // };
        // await admin.messaging().send(message);

        console.log(
            `[PUSH] Would send to ${user.pushPlatform} (${user.pushToken.slice(0, 10)}...):`,
            payload
        );
    } catch (err) {
        console.error("[PUSH] Failed to send notification:", err);
    }
}

/**
 * Register a push token for a user.
 */
export async function registerPushToken(
    userId: string,
    pushToken: string,
    platform: "ios" | "android"
): Promise<void> {
    await User.findByIdAndUpdate(userId, {
        pushToken,
        pushPlatform: platform,
    });
    console.log(`[PUSH] Registered ${platform} token for user ${userId}`);
}

/**
 * Remove push token (on logout).
 */
export async function removePushToken(userId: string): Promise<void> {
    await User.findByIdAndUpdate(userId, {
        pushToken: null,
        pushPlatform: null,
    });
}
