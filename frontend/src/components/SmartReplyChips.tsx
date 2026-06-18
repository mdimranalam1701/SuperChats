import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from "react-native";
import { Colors, Spacing, FontSize, BorderRadius } from "../theme";

interface Props {
    suggestions: string[];
    isLoading: boolean;
    onSelect: (text: string) => void;
}

export default function SmartReplyChips({ suggestions, isLoading, onSelect }: Props) {
    if (isLoading) {
        return (
            <View style={styles.container}>
                <ActivityIndicator size="small" color={Colors.primary} />
            </View>
        );
    }

    if (suggestions.length === 0) return null;

    return (
        <View style={styles.container}>
            <Text style={styles.label}>✨ Smart Replies</Text>
            <View style={styles.chipsRow}>
                {suggestions.map((suggestion, index) => (
                    <TouchableOpacity
                        key={index}
                        style={styles.chip}
                        onPress={() => onSelect(suggestion)}
                        activeOpacity={0.7}
                    >
                        <Text style={styles.chipText}>{suggestion}</Text>
                    </TouchableOpacity>
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.xs,
    },
    label: {
        fontSize: FontSize.xs,
        color: Colors.textTertiary,
        marginBottom: Spacing.xs,
    },
    chipsRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: Spacing.xs,
    },
    chip: {
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.full,
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.xs + 2,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    chipText: {
        fontSize: FontSize.sm,
        color: Colors.textPrimary,
    },
});
