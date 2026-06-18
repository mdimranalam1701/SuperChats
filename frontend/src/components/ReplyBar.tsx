import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Colors, Spacing, FontSize, BorderRadius } from "../theme";
import type { Message } from "../types";

interface Props {
    message: Message;
    onCancel: () => void;
}

export default function ReplyBar({ message, onCancel }: Props) {
    const senderName =
        typeof message.senderId === "string"
            ? "User"
            : message.senderId?.displayName ?? "User";

    const preview =
        message.messageType === "text"
            ? message.body.slice(0, 80)
            : `[${message.messageType}]`;

    return (
        <View style={styles.container}>
            <View style={styles.replyIndicator} />
            <View style={styles.content}>
                <Text style={styles.senderName}>{senderName}</Text>
                <Text style={styles.preview} numberOfLines={1}>
                    {preview}
                </Text>
            </View>
            <TouchableOpacity onPress={onCancel} style={styles.closeButton}>
                <Text style={styles.closeIcon}>✕</Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: Colors.surface,
        borderLeftWidth: 3,
        borderLeftColor: Colors.primary,
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm,
        marginHorizontal: Spacing.md,
        marginBottom: Spacing.xs,
        borderRadius: BorderRadius.md,
    },
    replyIndicator: {
        // The borderLeftWidth handles the visual indicator
    },
    content: {
        flex: 1,
        marginLeft: Spacing.sm,
    },
    senderName: {
        fontSize: FontSize.sm,
        fontWeight: "600",
        color: Colors.primary,
    },
    preview: {
        fontSize: FontSize.sm,
        color: Colors.textSecondary,
        marginTop: 2,
    },
    closeButton: {
        padding: Spacing.xs,
        marginLeft: Spacing.sm,
    },
    closeIcon: {
        fontSize: FontSize.md,
        color: Colors.textTertiary,
    },
});
