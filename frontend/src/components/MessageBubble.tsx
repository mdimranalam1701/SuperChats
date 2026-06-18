import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { format } from "date-fns";
import { Colors, Spacing, FontSize, BorderRadius } from "../theme";
import ReactionBubble from "./ReactionBubble";
import type { Message } from "../types";

interface Props {
    message: Message;
    isOwn: boolean;
    currentUserId?: string;
    onLongPress?: (message: Message) => void;
    onReactionPress?: (messageId: string, emoji: string) => void;
    onThreadPress?: (message: Message) => void;
    onReplyPress?: (message: Message) => void;
}

export default function MessageBubble({
    message, isOwn, currentUserId,
    onLongPress, onReactionPress, onThreadPress, onReplyPress,
}: Props) {
    const [showReactions, setShowReactions] = useState(false);
    const time = format(new Date(message.createdAt), "HH:mm");
    const statusIcon = getStatusIcon(message.status, isOwn);
    const isThread = message.threadId !== null;
    const hasThread = message.threadCount > 0;

    return (
        <TouchableOpacity
            style={[styles.row, isOwn ? styles.rowOwn : styles.rowOther]}
            onLongPress={() => onLongPress?.(message)}
            onPress={() => {
                if (hasThread) onThreadPress?.(message);
                else if (message.replyTo && onReplyPress) onReplyPress(message);
            }}
            activeOpacity={0.8}
            delayLongPress={300}
        >
            <View style={[styles.bubble, isOwn ? styles.bubbleOwn : styles.bubbleOther]}>

                {/* ── Reply Preview ──────────────────── */}
                {message.replyTo && (
                    <TouchableOpacity
                        style={styles.replyPreview}
                        onPress={() => onReplyPress?.(message)}
                    >
                        <View style={styles.replyBar} />
                        <View style={styles.replyContent}>
                            <Text style={styles.replyName}>
                                {message.replyTo.senderName}
                            </Text>
                            <Text style={styles.replyText} numberOfLines={1}>
                                {message.replyTo.messageType === "text"
                                    ? message.replyTo.body
                                    : `[${message.replyTo.messageType}]`}
                            </Text>
                        </View>
                    </TouchableOpacity>
                )}

                {/* ── Message Body ───────────────────── */}
                {message.isEncrypted && (
                    <Text style={styles.encryptedBadge}>🔒 Encrypted</Text>
                )}

                {message.messageType === "text" ? (
                    <Text style={[styles.bodyText, isOwn ? styles.bodyTextOwn : styles.bodyTextOther]}>
                        {message.body}
                    </Text>
                ) : (
                    <View style={styles.mediaPlaceholder}>
                        <Text style={styles.mediaIcon}>
                            {getMediaIcon(message.messageType)}
                        </Text>
                        <Text style={[styles.mediaLabel, isOwn ? styles.bodyTextOwn : styles.bodyTextOther]}>
                            {message.messageType}
                        </Text>
                    </View>
                )}

                {/* ── Reactions ──────────────────────── */}
                {message.reactions && message.reactions.length > 0 && currentUserId && (
                    <ReactionBubble
                        reactions={message.reactions}
                        currentUserId={currentUserId}
                        onPress={(emoji) => onReactionPress?.(message._id, emoji)}
                    />
                )}

                {/* ── Thread Indicator ───────────────── */}
                {hasThread && (
                    <TouchableOpacity
                        style={styles.threadIndicator}
                        onPress={() => onThreadPress?.(message)}
                    >
                        <Text style={styles.threadText}>
                            💬 {message.threadCount} {message.threadCount === 1 ? "reply" : "replies"}
                        </Text>
                    </TouchableOpacity>
                )}

                {/* ── Timestamp + Status ─────────────── */}
                <View style={styles.metaRow}>
                    {message.expiresAt && (
                        <Text style={styles.disappearingIcon}>⏳</Text>
                    )}
                    <Text style={[styles.timeText, isOwn ? styles.timeTextOwn : styles.timeTextOther]}>
                        {time}
                    </Text>
                    {statusIcon}
                </View>
            </View>
        </TouchableOpacity>
    );
}

function getStatusIcon(status: Message["status"], isOwn: boolean) {
    if (!isOwn) return null;
    switch (status) {
        case "sent":
            return <Text style={styles.statusIcon}>✓</Text>;
        case "delivered":
            return <Text style={styles.statusIcon}>✓✓</Text>;
        case "read":
            return <Text style={[styles.statusIcon, styles.statusRead]}>✓✓</Text>;
        default:
            return null;
    }
}

function getMediaIcon(type: string): string {
    switch (type) {
        case "image": return "🖼️";
        case "video": return "🎬";
        case "audio": return "🎵";
        case "file": return "📎";
        default: return "📄";
    }
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        marginVertical: 2,
    },
    rowOwn: { justifyContent: "flex-end" },
    rowOther: { justifyContent: "flex-start" },
    bubble: {
        maxWidth: "78%",
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm,
        borderRadius: BorderRadius.lg,
    },
    bubbleOwn: {
        backgroundColor: Colors.bubbleSent,
        borderBottomRightRadius: BorderRadius.sm,
    },
    bubbleOther: {
        backgroundColor: Colors.bubbleReceived,
        borderBottomLeftRadius: BorderRadius.sm,
    },
    /* ── Reply Preview ────────────────────────────── */
    replyPreview: {
        flexDirection: "row",
        marginBottom: Spacing.xs,
        paddingBottom: Spacing.xs,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: "rgba(255,255,255,0.2)",
    },
    replyBar: {
        width: 3,
        backgroundColor: "rgba(255,255,255,0.5)",
        borderRadius: 2,
        marginRight: Spacing.sm,
    },
    replyContent: { flex: 1 },
    replyName: {
        fontSize: FontSize.xs,
        fontWeight: "600",
        color: "rgba(255,255,255,0.8)",
    },
    replyText: {
        fontSize: FontSize.xs,
        color: "rgba(255,255,255,0.6)",
    },
    /* ── Body ─────────────────────────────────────── */
    encryptedBadge: {
        fontSize: FontSize.xs,
        color: "rgba(255,255,255,0.5)",
        marginBottom: 2,
    },
    bodyText: {
        fontSize: FontSize.md,
        lineHeight: 20,
    },
    bodyTextOwn: { color: Colors.bubbleSentText },
    bodyTextOther: { color: Colors.bubbleReceivedText },
    mediaPlaceholder: {
        alignItems: "center",
        paddingVertical: Spacing.sm,
    },
    mediaIcon: { fontSize: 28 },
    mediaLabel: {
        fontSize: FontSize.xs,
        marginTop: Spacing.xs,
        textTransform: "capitalize",
    },
    /* ── Thread ───────────────────────────────────── */
    threadIndicator: {
        marginTop: Spacing.xs,
        paddingTop: Spacing.xs,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: "rgba(255,255,255,0.2)",
    },
    threadText: {
        fontSize: FontSize.xs,
        color: "rgba(255,255,255,0.7)",
        fontWeight: "500",
    },
    /* ── Meta Row ─────────────────────────────────── */
    metaRow: {
        flexDirection: "row",
        justifyContent: "flex-end",
        alignItems: "center",
        marginTop: 2,
    },
    disappearingIcon: {
        fontSize: 10,
        marginRight: 3,
    },
    timeText: { fontSize: FontSize.xs },
    timeTextOwn: { color: "rgba(255,255,255,0.6)" },
    timeTextOther: { color: Colors.textTertiary },
    statusIcon: {
        fontSize: FontSize.xs,
        color: "rgba(255,255,255,0.6)",
        marginLeft: 4,
    },
    statusRead: { color: "#93C5FD" },
});
