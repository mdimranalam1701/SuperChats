import React, { useEffect, useState, useCallback, useRef } from "react";
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    KeyboardAvoidingView,
    Platform,
    ActivityIndicator,
} from "react-native";
import { FlashList } from "@shopify/flash-list";
import { threadApi } from "../../api/client";
import { emitThreadReply } from "../../socket";
import { useAuthStore } from "../../store/authStore";
import { useMessageStore } from "../../store/messageStore";
import { Colors, Spacing, FontSize, BorderRadius } from "../../theme";
import MessageBubble from "../../components/MessageBubble";
import type { Message } from "../../types";

export default function ThreadViewScreen({ route }: any) {
    const { parentMessageId, conversationId } = route.params;
    const { user } = useAuthStore();
    const { messagesByConversation } = useMessageStore();

    const [parentMessage, setParentMessage] = useState<Message | null>(null);
    const [replies, setReplies] = useState<Message[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [inputText, setInputText] = useState("");

    // Try to get parent from message store first
    useEffect(() => {
        const messages = messagesByConversation[conversationId] ?? [];
        const found = messages.find((m) => m._id === parentMessageId);
        if (found) {
            setParentMessage(found);
        }

        // Fetch thread replies
        (async () => {
            try {
                const { data } = await threadApi.getReplies(parentMessageId);
                if (data.success && data.data) {
                    const threadData = data.data as any;
                    setParentMessage(threadData.parentMessage ?? found);
                    setReplies(threadData.replies ?? []);
                }
            } catch {
                // Use parent from store if API fails
            } finally {
                setIsLoading(false);
            }
        })();
    }, [parentMessageId]);

    // Subscribe to new thread replies from socket
    useEffect(() => {
        const { threadReplies } = useMessageStore.getState();
        const storeReplies = threadReplies[parentMessageId];
        if (storeReplies && storeReplies.length > replies.length) {
            setReplies(storeReplies);
        }
    }, [messagesByConversation]);

    const handleSend = useCallback(async () => {
        const text = inputText.trim();
        if (!text) return;

        setInputText("");

        // Optimistic
        const tempId = `temp_${Date.now()}`;
        const optimisticMessage: Message = {
            _id: tempId,
            conversationId,
            senderId: "me" as any,
            messageType: "text",
            body: text,
            mediaUrl: null,
            status: "sent",
            readBy: [],
            reactions: [],
            replyTo: null,
            threadId: parentMessageId,
            threadCount: 0,
            expiresAt: null,
            isEncrypted: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };

        setReplies((prev) => [...prev, optimisticMessage]);

        await emitThreadReply({
            parentMessageId,
            conversationId,
            messageType: "text",
            body: text,
        });
    }, [inputText, parentMessageId, conversationId]);

    const renderReply = useCallback(
        ({ item }: { item: Message }) => {
            const senderId =
                typeof item.senderId === "string"
                    ? item.senderId
                    : item.senderId?._id;
            const isOwn = senderId === user?._id || senderId === "me";
            return <MessageBubble message={item} isOwn={isOwn} />;
        },
        [user]
    );

    if (isLoading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
        >
            {/* Parent Message */}
            {parentMessage && (
                <View style={styles.parentContainer}>
                    <Text style={styles.parentLabel}>Original message</Text>
                    <View style={styles.parentBubble}>
                        <Text style={styles.parentBody} numberOfLines={3}>
                            {parentMessage.body}
                        </Text>
                    </View>
                    <Text style={styles.replyCount}>
                        {replies.length} {replies.length === 1 ? "reply" : "replies"}
                    </Text>
                </View>
            )}

            {/* Thread Replies */}
            <View style={styles.repliesContainer}>
                <FlashList
                    data={replies}
                    renderItem={renderReply}
                    keyExtractor={(item) => item._id}
                    estimatedItemSize={60}
                    contentContainerStyle={styles.repliesList}
                />
            </View>

            {/* Input */}
            <View style={styles.inputBar}>
                <TextInput
                    style={styles.textInput}
                    placeholder="Reply in thread..."
                    placeholderTextColor={Colors.textTertiary}
                    value={inputText}
                    onChangeText={setInputText}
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
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    parentContainer: {
        padding: Spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: Colors.divider,
        backgroundColor: Colors.surface,
    },
    parentLabel: {
        fontSize: FontSize.xs,
        color: Colors.textTertiary,
        marginBottom: Spacing.xs,
    },
    parentBubble: {
        backgroundColor: Colors.background,
        borderRadius: BorderRadius.md,
        padding: Spacing.md,
    },
    parentBody: {
        fontSize: FontSize.md,
        color: Colors.textPrimary,
    },
    replyCount: {
        fontSize: FontSize.xs,
        color: Colors.textSecondary,
        marginTop: Spacing.xs,
    },
    repliesContainer: {
        flex: 1,
    },
    repliesList: {
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm,
    },
    inputBar: {
        flexDirection: "row",
        alignItems: "flex-end",
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm,
        borderTopWidth: 1,
        borderTopColor: Colors.divider,
        backgroundColor: Colors.background,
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
    },
    sendButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: Colors.primary,
        justifyContent: "center",
        alignItems: "center",
        marginLeft: Spacing.sm,
    },
    sendButtonDisabled: {
        backgroundColor: Colors.textTertiary,
    },
    sendIcon: {
        color: Colors.textInverse,
        fontSize: FontSize.lg,
    },
});
