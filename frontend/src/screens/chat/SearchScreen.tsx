import React, { useState, useCallback } from "react";
import {
    View,
    Text,
    TextInput,
    StyleSheet,
    ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { FlashList } from "@shopify/flash-list";
import { searchApi } from "../../api/client";
import { Colors, Spacing, FontSize, BorderRadius } from "../../theme";
import type { Message } from "../../types";
import { format } from "date-fns";

export default function SearchScreen({ route }: any) {
    const conversationId = route?.params?.conversationId;
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<Message[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [hasSearched, setHasSearched] = useState(false);

    const handleSearch = useCallback(async (text: string) => {
        setQuery(text);
        if (text.trim().length < 2) {
            setResults([]);
            setHasSearched(false);
            return;
        }

        setIsLoading(true);
        setHasSearched(true);
        try {
            const { data } = await searchApi.messages(
                text.trim(),
                conversationId,
                1,
                30
            );
            if (data.success && data.data) {
                setResults(data.data as Message[]);
            }
        } catch {
            setResults([]);
        } finally {
            setIsLoading(false);
        }
    }, [conversationId]);

    const renderResult = useCallback(({ item }: { item: Message }) => {
        const senderName =
            typeof item.senderId === "string"
                ? "User"
                : item.senderId?.displayName ?? "User";
        const time = format(new Date(item.createdAt), "MMM d, HH:mm");

        return (
            <View style={styles.resultItem}>
                <View style={styles.resultHeader}>
                    <Text style={styles.resultSender}>{senderName}</Text>
                    <Text style={styles.resultTime}>{time}</Text>
                </View>
                <Text style={styles.resultBody} numberOfLines={2}>
                    {highlightMatch(item.body, query)}
                </Text>
            </View>
        );
    }, [query]);

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <View style={styles.searchBar}>
                <TextInput
                    style={styles.searchInput}
                    placeholder="Search messages..."
                    placeholderTextColor={Colors.textTertiary}
                    value={query}
                    onChangeText={handleSearch}
                    autoFocus
                    autoCapitalize="none"
                />
            </View>

            {isLoading ? (
                <ActivityIndicator
                    style={{ marginTop: Spacing.xxl }}
                    color={Colors.primary}
                />
            ) : (
                <FlashList
                    data={results}
                    renderItem={renderResult}
                    keyExtractor={(item) => item._id}
                    estimatedItemSize={72}
                    ListEmptyComponent={
                        hasSearched ? (
                            <View style={styles.empty}>
                                <Text style={styles.emptyIcon}>🔍</Text>
                                <Text style={styles.emptyText}>
                                    No messages found
                                </Text>
                            </View>
                        ) : (
                            <View style={styles.empty}>
                                <Text style={styles.emptyIcon}>💬</Text>
                                <Text style={styles.emptyText}>
                                    Search across your messages
                                </Text>
                            </View>
                        )
                    }
                />
            )}
        </SafeAreaView>
    );
}

function highlightMatch(text: string, query: string): React.ReactNode {
    if (!query) return text;
    const parts = text.split(new RegExp(`(${query})`, "gi"));
    return parts.map((part, i) =>
        part.toLowerCase() === query.toLowerCase() ? (
            <Text key={i} style={styles.highlight}>
                {part}
            </Text>
        ) : (
            part
        )
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    searchBar: {
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: Colors.divider,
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
    resultItem: {
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: Colors.divider,
    },
    resultHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginBottom: 4,
    },
    resultSender: {
        fontSize: FontSize.sm,
        fontWeight: "600",
        color: Colors.primary,
    },
    resultTime: {
        fontSize: FontSize.xs,
        color: Colors.textTertiary,
    },
    resultBody: {
        fontSize: FontSize.md,
        color: Colors.textPrimary,
        lineHeight: 20,
    },
    highlight: {
        backgroundColor: "#FEF08A",
        fontWeight: "600",
    },
    empty: {
        alignItems: "center",
        paddingTop: 80,
    },
    emptyIcon: {
        fontSize: 48,
        marginBottom: Spacing.lg,
    },
    emptyText: {
        fontSize: FontSize.md,
        color: Colors.textSecondary,
    },
});
