import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, Image } from "react-native";
import { format, isToday, isYesterday } from "date-fns";
import { Colors, Spacing, FontSize, BorderRadius } from "../theme";
import type { Conversation, User } from "../types";

interface Props {
    conversation: Conversation;
    currentUserId: string;
    onPress: () => void;
    unreadCount?: number;
}

export default function ConversationItem({
    conversation,
    currentUserId,
    onPress,
    unreadCount = 0,
}: Props) {
    const otherParticipant = conversation.participants.find(
        (p) => p._id !== currentUserId
    );

    const name = conversation.isGroupChat
        ? conversation.groupName ?? "Group"
        : otherParticipant?.displayName ?? "Unknown";

    const avatarUrl = conversation.isGroupChat
        ? conversation.groupAvatarUrl
        : otherParticipant?.profilePictureUrl;

    const lastMessageText = conversation.lastMessage?.text ?? "No messages yet";
    const lastMessageTime = conversation.lastMessage?.timestamp
        ? formatTimestamp(conversation.lastMessage.timestamp)
        : "";

    const isOnline =
        !conversation.isGroupChat && otherParticipant?.status === "online";

    return (
        <TouchableOpacity
            style={styles.container}
            onPress={onPress}
            activeOpacity={0.7}
        >
            {/* Avatar */}
            <View style={styles.avatarContainer}>
                {avatarUrl ? (
                    <Image source={{ uri: avatarUrl }} style={styles.avatar} />
                ) : (
                    <View style={[styles.avatar, styles.avatarPlaceholder]}>
                        <Text style={styles.avatarText}>
                            {name.charAt(0).toUpperCase()}
                        </Text>
                    </View>
                )}
                {isOnline && <View style={styles.onlineDot} />}
            </View>

            {/* Content */}
            <View style={styles.content}>
                <View style={styles.topRow}>
                    <Text style={styles.name} numberOfLines={1}>
                        {name}
                    </Text>
                    <Text style={[styles.time, unreadCount > 0 && styles.timeUnread]}>
                        {lastMessageTime}
                    </Text>
                </View>
                <View style={styles.bottomRow}>
                    <Text style={styles.lastMessage} numberOfLines={1}>
                        {lastMessageText}
                    </Text>
                    {unreadCount > 0 && (
                        <View style={styles.unreadBadge}>
                            <Text style={styles.unreadText}>
                                {unreadCount > 99 ? "99+" : unreadCount}
                            </Text>
                        </View>
                    )}
                </View>
            </View>
        </TouchableOpacity>
    );
}

function formatTimestamp(timestamp: string): string {
    const date = new Date(timestamp);
    if (isToday(date)) return format(date, "HH:mm");
    if (isYesterday(date)) return "Yesterday";
    return format(date, "dd/MM");
}

const styles = StyleSheet.create({
    container: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: Colors.divider,
    },
    avatarContainer: {
        position: "relative",
    },
    avatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
    },
    avatarPlaceholder: {
        backgroundColor: Colors.primary,
        justifyContent: "center",
        alignItems: "center",
    },
    avatarText: {
        color: Colors.textInverse,
        fontSize: FontSize.xl,
        fontWeight: "700",
    },
    onlineDot: {
        position: "absolute",
        bottom: 1,
        right: 1,
        width: 14,
        height: 14,
        borderRadius: 7,
        backgroundColor: Colors.online,
        borderWidth: 2,
        borderColor: Colors.background,
    },
    content: {
        flex: 1,
        marginLeft: Spacing.md,
    },
    topRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    name: {
        flex: 1,
        fontSize: FontSize.md,
        fontWeight: "600",
        color: Colors.textPrimary,
    },
    time: {
        fontSize: FontSize.xs,
        color: Colors.textTertiary,
        marginLeft: Spacing.sm,
    },
    timeUnread: {
        color: Colors.primary,
        fontWeight: "600",
    },
    bottomRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    lastMessage: {
        flex: 1,
        fontSize: FontSize.sm,
        color: Colors.textSecondary,
        marginTop: 2,
    },
    unreadBadge: {
        backgroundColor: Colors.primary,
        borderRadius: BorderRadius.full,
        minWidth: 20,
        height: 20,
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: 6,
        marginLeft: Spacing.sm,
    },
    unreadText: {
        color: Colors.textInverse,
        fontSize: FontSize.xs,
        fontWeight: "700",
    },
});
