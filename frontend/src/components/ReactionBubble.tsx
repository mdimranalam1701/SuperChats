import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Colors, Spacing, FontSize, BorderRadius } from "../theme";
import type { Message, MessageReaction } from "../types";

interface Props {
    reactions: MessageReaction[];
    currentUserId: string;
    onPress: (emoji: string) => void;
}

export default function ReactionBubble({ reactions, currentUserId, onPress }: Props) {
    if (!reactions || reactions.length === 0) return null;

    // Group reactions by emoji
    const grouped = reactions.reduce<Record<string, string[]>>((acc, r) => {
        if (!acc[r.emoji]) acc[r.emoji] = [];
        acc[r.emoji].push(r.userId);
        return acc;
    }, {});

    return (
        <View style={styles.container}>
            {Object.entries(grouped).map(([emoji, userIds]) => {
                const hasOwn = userIds.includes(currentUserId);
                return (
                    <TouchableOpacity
                        key={emoji}
                        style={[styles.reaction, hasOwn && styles.reactionOwn]}
                        onPress={() => onPress(emoji)}
                        activeOpacity={0.7}
                    >
                        <Text style={styles.emoji}>{emoji}</Text>
                        {userIds.length > 1 && (
                            <Text style={styles.count}>{userIds.length}</Text>
                        )}
                    </TouchableOpacity>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 4,
        marginTop: 4,
    },
    reaction: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: Colors.surfaceElevated,
        borderRadius: BorderRadius.full,
        paddingHorizontal: Spacing.sm,
        paddingVertical: 2,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    reactionOwn: {
        backgroundColor: "#EEF2FF",
        borderColor: Colors.primaryLight,
    },
    emoji: {
        fontSize: 14,
    },
    count: {
        fontSize: FontSize.xs,
        color: Colors.textSecondary,
        marginLeft: 3,
        fontWeight: "500",
    },
});
