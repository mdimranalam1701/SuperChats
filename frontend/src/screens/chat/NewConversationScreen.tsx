import React, { useState, useCallback } from "react";
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    FlatList,
    ActivityIndicator,
    Alert,
} from "react-native";
import { useAuthStore } from "../../store/authStore";
import { useConversationStore } from "../../store/conversationStore";
import { userApi } from "../../api/client";
import { Colors, Spacing, FontSize, BorderRadius } from "../../theme";
import type { User } from "../../types";

export default function NewConversationScreen({ navigation }: any) {
    const { user: currentUser } = useAuthStore();
    const { createConversation } = useConversationStore();
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<User[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [isCreating, setIsCreating] = useState(false);
    const [selectedUsers, setSelectedUsers] = useState<User[]>([]);

    /* ── Search Users ──────────────────────────────── */
    const handleSearch = useCallback(async (text: string) => {
        setQuery(text);
        if (text.trim().length < 2) {
            setResults([]);
            return;
        }

        setIsSearching(true);
        try {
            const { data } = await userApi.search(text.trim());
            if (data.success && data.data) {
                setResults((data.data as User[]).filter(
                    (u) => u._id !== currentUser?._id
                ));
            }
        } catch {
            setResults([]);
        } finally {
            setIsSearching(false);
        }
    }, [currentUser]);

    /* ── Toggle User Selection ─────────────────────── */
    const toggleUser = useCallback((user: User) => {
        setSelectedUsers((prev) => {
            const exists = prev.find((u) => u._id === user._id);
            if (exists) return prev.filter((u) => u._id !== user._id);
            return [...prev, user];
        });
    }, []);

    /* ── Create Conversation ───────────────────────── */
    const handleCreate = useCallback(async () => {
        if (selectedUsers.length === 0) {
            Alert.alert("Error", "Select at least one user");
            return;
        }

        setIsCreating(true);
        try {
            const conversation = await createConversation(
                selectedUsers.map((u) => u._id),
                selectedUsers.length > 1,
                selectedUsers.length > 1 ? "New Group" : undefined
            );

            const otherUser = selectedUsers[0];
            navigation.replace("chat/[id]", {
                id: conversation._id,
                name:
                    selectedUsers.length > 1
                        ? conversation.groupName ?? "Group"
                        : otherUser.displayName,
            });
        } catch (err: any) {
            Alert.alert("Error", err.message ?? "Failed to create conversation");
        } finally {
            setIsCreating(false);
        }
    }, [selectedUsers, createConversation, navigation]);

    return (
        <View style={styles.container}>
            {/* Selected Users Chips */}
            {selectedUsers.length > 0 && (
                <View style={styles.chipsRow}>
                    {selectedUsers.map((u) => (
                        <TouchableOpacity
                            key={u._id}
                            style={styles.chip}
                            onPress={() => toggleUser(u)}
                        >
                            <Text style={styles.chipText}>
                                {u.displayName} ✕
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
            )}

            {/* Search Input */}
            <View style={styles.searchContainer}>
                <TextInput
                    style={styles.searchInput}
                    placeholder="Search by username or name..."
                    placeholderTextColor={Colors.textTertiary}
                    value={query}
                    onChangeText={handleSearch}
                    autoCapitalize="none"
                    autoCorrect={false}
                />
            </View>

            {/* Results */}
            {isSearching ? (
                <ActivityIndicator
                    style={{ marginTop: Spacing.lg }}
                    color={Colors.primary}
                />
            ) : (
                <FlatList
                    data={results}
                    keyExtractor={(item) => item._id}
                    renderItem={({ item }) => {
                        const isSelected = selectedUsers.some(
                            (u) => u._id === item._id
                        );
                        return (
                            <TouchableOpacity
                                style={[
                                    styles.userRow,
                                    isSelected && styles.userRowSelected,
                                ]}
                                onPress={() => toggleUser(item)}
                            >
                                <View style={styles.userAvatar}>
                                    <Text style={styles.userAvatarText}>
                                        {item.displayName
                                            .charAt(0)
                                            .toUpperCase()}
                                    </Text>
                                </View>
                                <View style={styles.userInfo}>
                                    <Text style={styles.userDisplayName}>
                                        {item.displayName}
                                    </Text>
                                    <Text style={styles.userUsername}>
                                        @{item.username}
                                    </Text>
                                </View>
                                {isSelected && (
                                    <Text style={styles.checkmark}>✓</Text>
                                )}
                            </TouchableOpacity>
                        );
                    }}
                    ListEmptyComponent={
                        query.length >= 2 ? (
                            <Text style={styles.emptyText}>No users found</Text>
                        ) : null
                    }
                />
            )}

            {/* Create Button */}
            {selectedUsers.length > 0 && (
                <TouchableOpacity
                    style={[
                        styles.createButton,
                        isCreating && styles.createButtonDisabled,
                    ]}
                    onPress={handleCreate}
                    disabled={isCreating}
                >
                    {isCreating ? (
                        <ActivityIndicator color={Colors.textInverse} />
                    ) : (
                        <Text style={styles.createButtonText}>
                            Start Chat ({selectedUsers.length})
                        </Text>
                    )}
                </TouchableOpacity>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    chipsRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        padding: Spacing.md,
        gap: Spacing.xs,
    },
    chip: {
        backgroundColor: Colors.primaryLight,
        borderRadius: BorderRadius.full,
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.xs,
    },
    chipText: {
        color: Colors.textInverse,
        fontSize: FontSize.sm,
        fontWeight: "500",
    },
    searchContainer: {
        paddingHorizontal: Spacing.lg,
        paddingBottom: Spacing.md,
    },
    searchInput: {
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.md,
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.md,
        fontSize: FontSize.md,
        color: Colors.textPrimary,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    userRow: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: Colors.divider,
    },
    userRowSelected: {
        backgroundColor: "#EEF2FF",
    },
    userAvatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: Colors.primary,
        justifyContent: "center",
        alignItems: "center",
    },
    userAvatarText: {
        color: Colors.textInverse,
        fontSize: FontSize.lg,
        fontWeight: "600",
    },
    userInfo: {
        flex: 1,
        marginLeft: Spacing.md,
    },
    userDisplayName: {
        fontSize: FontSize.md,
        fontWeight: "600",
        color: Colors.textPrimary,
    },
    userUsername: {
        fontSize: FontSize.sm,
        color: Colors.textSecondary,
        marginTop: 2,
    },
    checkmark: {
        fontSize: FontSize.xl,
        color: Colors.primary,
        fontWeight: "700",
    },
    emptyText: {
        textAlign: "center",
        color: Colors.textSecondary,
        marginTop: Spacing.xxl,
        fontSize: FontSize.md,
    },
    createButton: {
        backgroundColor: Colors.primary,
        marginHorizontal: Spacing.lg,
        marginVertical: Spacing.md,
        borderRadius: BorderRadius.md,
        paddingVertical: Spacing.md + 2,
        alignItems: "center",
    },
    createButtonDisabled: {
        opacity: 0.6,
    },
    createButtonText: {
        color: Colors.textInverse,
        fontSize: FontSize.lg,
        fontWeight: "600",
    },
});
