import React, { useCallback, useEffect } from "react";
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    RefreshControl,
    ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { FlashList } from "@shopify/flash-list";
import { useConversationStore } from "../../store/conversationStore";
import { useAuthStore } from "../../store/authStore";
import { useMessageStore } from "../../store/messageStore";
import { Colors, Spacing, FontSize } from "../../theme";
import ConversationItem from "../../components/ConversationItem";
import type { Conversation } from "../../types";

export default function ChatsScreen({ navigation }: any) {
    const { conversations, isLoading, fetchConversations, hasMore } =
        useConversationStore();
    const { user } = useAuthStore();
    const { unreadCounts } = useMessageStore();

    useEffect(() => {
        fetchConversations(true);
    }, []);

    const handleRefresh = useCallback(() => {
        fetchConversations(true);
    }, []);

    const handleLoadMore = useCallback(() => {
        if (hasMore && !isLoading) {
            fetchConversations(false);
        }
    }, [hasMore, isLoading]);

    const handlePressConversation = useCallback(
        (conversation: Conversation) => {
            const otherParticipant = conversation.participants.find(
                (p) => p._id !== user?._id
            );
            const name = conversation.isGroupChat
                ? conversation.groupName ?? "Group"
                : otherParticipant?.displayName ?? "Chat";

            navigation.navigate("chat/[id]", {
                id: conversation._id,
                name,
            });
        },
        [user]
    );

    const renderConversation = useCallback(
        ({ item }: { item: Conversation }) => (
            <ConversationItem
                conversation={item}
                currentUserId={user?._id ?? ""}
                onPress={() => handlePressConversation(item)}
                unreadCount={unreadCounts[item._id] ?? 0}
            />
        ),
        [user, handlePressConversation, unreadCounts]
    );

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Chats</Text>
                <TouchableOpacity
                    style={styles.newChatButton}
                    onPress={() => navigation.navigate("conversation/new")}
                >
                    <Text style={styles.newChatIcon}>✏️</Text>
                </TouchableOpacity>
            </View>

            {/* Conversation List */}
            <FlashList
                data={conversations}
                renderItem={renderConversation}
                keyExtractor={(item) => item._id}
                estimatedItemSize={72}
                refreshControl={
                    <RefreshControl
                        refreshing={isLoading && conversations.length === 0}
                        onRefresh={handleRefresh}
                        tintColor={Colors.primary}
                    />
                }
                onEndReached={handleLoadMore}
                onEndReachedThreshold={0.5}
                ListEmptyComponent={
                    !isLoading ? (
                        <View style={styles.empty}>
                            <Text style={styles.emptyIcon}>💬</Text>
                            <Text style={styles.emptyTitle}>
                                No conversations yet
                            </Text>
                            <Text style={styles.emptySubtitle}>
                                Start a new chat to begin messaging
                            </Text>
                        </View>
                    ) : null
                }
                ListFooterComponent={
                    isLoading && conversations.length > 0 ? (
                        <ActivityIndicator
                            style={{ padding: Spacing.lg }}
                            color={Colors.primary}
                        />
                    ) : null
                }
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    header: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: Colors.divider,
    },
    headerTitle: {
        fontSize: FontSize.xxxl,
        fontWeight: "700",
        color: Colors.textPrimary,
    },
    newChatButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: Colors.primary,
        justifyContent: "center",
        alignItems: "center",
    },
    newChatIcon: {
        fontSize: FontSize.lg,
    },
    empty: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        paddingTop: 120,
    },
    emptyIcon: {
        fontSize: 48,
        marginBottom: Spacing.lg,
    },
    emptyTitle: {
        fontSize: FontSize.xl,
        fontWeight: "600",
        color: Colors.textPrimary,
        marginBottom: Spacing.xs,
    },
    emptySubtitle: {
        fontSize: FontSize.md,
        color: Colors.textSecondary,
    },
});
