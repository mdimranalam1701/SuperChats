import React, { useEffect, useCallback, useState, useRef } from "react";
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    KeyboardAvoidingView,
    Platform,
    ActivityIndicator,
    Alert,
} from "react-native";
import { FlashList } from "@shopify/flash-list";
import * as ImagePicker from "expo-image-picker";
import { useMessageStore } from "../../store/messageStore";
import { useAuthStore } from "../../store/authStore";
import { emitTyping } from "../../socket";
import { mediaApi, smartReplyApi } from "../../api/client";
import { Colors, Spacing, FontSize, BorderRadius } from "../../theme";
import MessageBubble from "../../components/MessageBubble";
import TypingIndicator from "../../components/TypingIndicator";
import ReactionPicker from "../../components/ReactionPicker";
import ReplyBar from "../../components/ReplyBar";
import SmartReplyChips from "../../components/SmartReplyChips";
import type { Message } from "../../types";

const DISAPPEARING_OPTIONS = [
    { label: "Off", value: 0 },
    { label: "24h", value: 86400 },
    { label: "7 days", value: 604800 },
    { label: "90 days", value: 7776000 },
];

export default function ChatRoomScreen({ route, navigation }: any) {
    const { id: conversationId, name } = route.params;
    const { user } = useAuthStore();
    const {
        messagesByConversation,
        fetchMessages,
        sendMessage,
        typingUsers,
        hasMoreByConversation,
        loadingStates,
        replyingTo,
        setReplyingTo,
        toggleReaction,
        clearUnread,
    } = useMessageStore();

    const [inputText, setInputText] = useState("");
    const [reactionPickerMessage, setReactionPickerMessage] = useState<Message | null>(null);
    const [smartReplies, setSmartReplies] = useState<string[]>([]);
    const [smartRepliesLoading, setSmartRepliesLoading] = useState(false);
    const [expiresInSeconds, setExpiresInSeconds] = useState<number>(0);
    const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const isTypingRef = useRef(false);

    const messages = messagesByConversation[conversationId] ?? [];
    const isLoading = loadingStates[conversationId] ?? false;
    const hasMore = hasMoreByConversation[conversationId] ?? true;
    const typingSet = typingUsers[conversationId] ?? new Set();
    const currentReplyTo = replyingTo[conversationId] ?? null;

    useEffect(() => {
        fetchMessages(conversationId, true);
        clearUnread(conversationId);

        // Fetch smart replies
        (async () => {
            setSmartRepliesLoading(true);
            try {
                const { data } = await smartReplyApi.getSuggestions(conversationId);
                if (data.success && data.data) {
                    setSmartReplies((data.data as any).suggestions ?? []);
                }
            } catch {
                // Silent fail
            } finally {
                setSmartRepliesLoading(false);
            }
        })();
    }, [conversationId]);

    // Update header with search and gallery buttons
    useEffect(() => {
        navigation.setOptions({
            title: name,
            headerRight: () => (
                <View style={{ flexDirection: "row", gap: 12 }}>
                    <TouchableOpacity
                        onPress={() => navigation.navigate("search", { conversationId })}
                    >
                        <Text style={{ fontSize: 18 }}>🔍</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        onPress={() => navigation.navigate("media-gallery", { conversationId })}
                    >
                        <Text style={{ fontSize: 18 }}>🖼️</Text>
                    </TouchableOpacity>
                </View>
            ),
        });
    }, [navigation, name, conversationId]);

    /* ── Typing Indicator Logic ────────────────────── */
    const handleTextChange = useCallback(
        (text: string) => {
            setInputText(text);
            if (!isTypingRef.current && text.length > 0) {
                isTypingRef.current = true;
                emitTyping(conversationId, true);
            }
            if (typingTimeoutRef.current) {
                clearTimeout(typingTimeoutRef.current);
            }
            typingTimeoutRef.current = setTimeout(() => {
                if (isTypingRef.current) {
                    isTypingRef.current = false;
                    emitTyping(conversationId, false);
                }
            }, 2_000);
        },
        [conversationId]
    );

    /* ── Send Message ──────────────────────────────── */
    const handleSend = useCallback(async () => {
        const text = inputText.trim();
        if (!text) return;

        setInputText("");
        setSmartReplies([]);

        if (isTypingRef.current) {
            isTypingRef.current = false;
            emitTyping(conversationId, false);
        }
        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
        }

        const replyPayload = currentReplyTo
            ? {
                messageId: currentReplyTo._id,
                body: currentReplyTo.body,
                senderName:
                    typeof currentReplyTo.senderId === "string"
                        ? "User"
                        : currentReplyTo.senderId?.displayName ?? "User",
                messageType: currentReplyTo.messageType,
            }
            : undefined;

        await sendMessage({
            conversationId,
            body: text,
            messageType: "text",
            replyTo: replyPayload,
            expiresInSeconds: expiresInSeconds || undefined,
        });
    }, [inputText, conversationId, currentReplyTo, expiresInSeconds]);

    /* ── Media Picker ──────────────────────────────── */
    const handlePickImage = useCallback(async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.All,
            quality: 0.8,
            allowsEditing: false,
        });

        if (result.canceled || !result.assets[0]) return;

        const asset = result.assets[0];
        const mimeType = asset.mimeType ?? "image/jpeg";

        try {
            // Get presigned URL
            const { data } = await mediaApi.getPresignedUrl("message", mimeType);
            if (!data.success || !data.data) {
                Alert.alert("Error", "Failed to get upload URL");
                return;
            }

            const { uploadUrl, publicUrl } = data.data as any;

            // Upload to S3
            const response = await fetch(asset.uri);
            const blob = await response.blob();
            await fetch(uploadUrl, {
                method: "PUT",
                headers: { "Content-Type": mimeType },
                body: blob,
            });

            // Send message with media
            const messageType = mimeType.startsWith("image/")
                ? "image"
                : mimeType.startsWith("video/")
                    ? "video"
                    : "file";

            await sendMessage({
                conversationId,
                body: "",
                messageType: messageType as any,
                mediaUrl: publicUrl,
                mediaMimeType: mimeType,
            });
        } catch (err) {
            Alert.alert("Error", "Failed to upload media");
        }
    }, [conversationId]);

    /* ── Long Press → Reaction Picker ──────────────── */
    const handleLongPress = useCallback((message: Message) => {
        setReactionPickerMessage(message);
    }, []);

    /* ── Reaction Select ───────────────────────────── */
    const handleReactionSelect = useCallback(
        (emoji: string) => {
            if (reactionPickerMessage) {
                toggleReaction(reactionPickerMessage._id, emoji, conversationId);
            }
        },
        [reactionPickerMessage, conversationId]
    );

    /* ── Thread Press ──────────────────────────────── */
    const handleThreadPress = useCallback(
        (message: Message) => {
            navigation.navigate("thread", {
                parentMessageId: message._id,
                conversationId,
            });
        },
        [navigation, conversationId]
    );

    /* ── Load More ─────────────────────────────────── */
    const handleLoadMore = useCallback(() => {
        if (hasMore && !isLoading) {
            fetchMessages(conversationId, false);
        }
    }, [hasMore, isLoading, conversationId]);

    /* ── Render Message ────────────────────────────── */
    const renderMessage = useCallback(
        ({ item }: { item: Message }) => {
            const senderId =
                typeof item.senderId === "string"
                    ? item.senderId
                    : item.senderId?._id;
            const isOwn = senderId === user?._id || senderId === "me";

            return (
                <MessageBubble
                    message={item}
                    isOwn={isOwn}
                    currentUserId={user?._id}
                    onLongPress={handleLongPress}
                    onReactionPress={(msgId, emoji) =>
                        toggleReaction(msgId, emoji, conversationId)
                    }
                    onThreadPress={handleThreadPress}
                    onReplyPress={(msg) => setReplyingTo(conversationId, msg)}
                />
            );
        },
        [user, handleLongPress, handleThreadPress, conversationId]
    );

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
        >
            {/* Messages */}
            <View style={styles.messagesContainer}>
                {isLoading && messages.length === 0 ? (
                    <ActivityIndicator
                        style={{ flex: 1 }}
                        color={Colors.primary}
                        size="large"
                    />
                ) : (
                    <FlashList
                        data={messages}
                        renderItem={renderMessage}
                        keyExtractor={(item) => item._id}
                        estimatedItemSize={80}
                        inverted={false}
                        onEndReached={handleLoadMore}
                        onEndReachedThreshold={0.3}
                        contentContainerStyle={styles.messagesList}
                        ListHeaderComponent={
                            typingSet.size > 0 ? <TypingIndicator /> : null
                        }
                        ListEmptyComponent={
                            <View style={styles.emptyChat}>
                                <Text style={styles.emptyChatText}>
                                    No messages yet. Say hello! 👋
                                </Text>
                            </View>
                        }
                    />
                )}
            </View>

            {/* Smart Replies */}
            <SmartReplyChips
                suggestions={smartReplies}
                isLoading={smartRepliesLoading}
                onSelect={(text) => {
                    setInputText(text);
                    setSmartReplies([]);
                }}
            />

            {/* Reply Bar */}
            {currentReplyTo && (
                <ReplyBar
                    message={currentReplyTo}
                    onCancel={() => setReplyingTo(conversationId, null)}
                />
            )}

            {/* Disappearing Messages Toggle */}
            {expiresInSeconds > 0 && (
                <View style={styles.disappearingBadge}>
                    <Text style={styles.disappearingText}>
                        ⏳ Disappearing: {DISAPPEARING_OPTIONS.find((o) => o.value === expiresInSeconds)?.label ?? "On"}
                    </Text>
                </View>
            )}

            {/* Input Bar */}
            <View style={styles.inputBar}>
                <TouchableOpacity
                    style={styles.attachButton}
                    onPress={handlePickImage}
                >
                    <Text style={styles.attachIcon}>📎</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.timerButton}
                    onPress={() => {
                        const currentIndex = DISAPPEARING_OPTIONS.findIndex(
                            (o) => o.value === expiresInSeconds
                        );
                        const nextIndex =
                            (currentIndex + 1) % DISAPPEARING_OPTIONS.length;
                        setExpiresInSeconds(DISAPPEARING_OPTIONS[nextIndex].value);
                    }}
                >
                    <Text style={styles.timerIcon}>
                        {expiresInSeconds > 0 ? "⏳" : "🕐"}
                    </Text>
                </TouchableOpacity>

                <TextInput
                    style={styles.textInput}
                    placeholder="Type a message..."
                    placeholderTextColor={Colors.textTertiary}
                    value={inputText}
                    onChangeText={handleTextChange}
                    multiline
                    maxLength={5000}
                />

                <TouchableOpacity
                    style={[
                        styles.sendButton,
                        !inputText.trim() && styles.sendButtonDisabled,
                    ]}
                    onPress={handleSend}
                    disabled={!inputText.trim()}
                >
                    <Text style={styles.sendIcon}>➤</Text>
                </TouchableOpacity>
            </View>

            {/* Reaction Picker Modal */}
            <ReactionPicker
                visible={reactionPickerMessage !== null}
                onClose={() => setReactionPickerMessage(null)}
                onSelect={handleReactionSelect}
            />
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    messagesContainer: {
        flex: 1,
    },
    messagesList: {
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm,
    },
    emptyChat: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        paddingTop: 120,
    },
    emptyChatText: {
        fontSize: FontSize.md,
        color: Colors.textSecondary,
    },
    disappearingBadge: {
        backgroundColor: "#FEF3C7",
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.xs,
        marginHorizontal: Spacing.md,
        borderRadius: BorderRadius.sm,
    },
    disappearingText: {
        fontSize: FontSize.xs,
        color: "#92400E",
        textAlign: "center",
    },
    inputBar: {
        flexDirection: "row",
        alignItems: "flex-end",
        paddingHorizontal: Spacing.sm,
        paddingVertical: Spacing.sm,
        borderTopWidth: 1,
        borderTopColor: Colors.divider,
        backgroundColor: Colors.background,
    },
    attachButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: "center",
        alignItems: "center",
    },
    attachIcon: {
        fontSize: 20,
    },
    timerButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: "center",
        alignItems: "center",
    },
    timerIcon: {
        fontSize: 18,
    },
    textInput: {
        flex: 1,
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.xl,
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.sm + 2,
        fontSize: FontSize.md,
        color: Colors.textPrimary,
        maxHeight: 100,
        borderWidth: 1,
        borderColor: Colors.border,
        marginHorizontal: Spacing.xs,
    },
    sendButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: Colors.primary,
        justifyContent: "center",
        alignItems: "center",
    },
    sendButtonDisabled: {
        backgroundColor: Colors.textTertiary,
    },
    sendIcon: {
        color: Colors.textInverse,
        fontSize: FontSize.lg,
    },
});
