import React from "react";
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    Modal,
} from "react-native";
import { Colors, Spacing, FontSize, BorderRadius } from "../theme";

const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏", "🔥", "👏"];

interface Props {
    visible: boolean;
    onClose: () => void;
    onSelect: (emoji: string) => void;
}

export default function ReactionPicker({ visible, onClose, onSelect }: Props) {
    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <TouchableOpacity
                style={styles.overlay}
                activeOpacity={1}
                onPress={onClose}
            >
                <View style={styles.container}>
                    <Text style={styles.title}>React</Text>
                    <View style={styles.grid}>
                        {QUICK_REACTIONS.map((emoji) => (
                            <TouchableOpacity
                                key={emoji}
                                style={styles.emojiButton}
                                onPress={() => {
                                    onSelect(emoji);
                                    onClose();
                                }}
                            >
                                <Text style={styles.emoji}>{emoji}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>
            </TouchableOpacity>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.4)",
        justifyContent: "center",
        alignItems: "center",
    },
    container: {
        backgroundColor: Colors.background,
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        width: "80%",
        maxWidth: 320,
    },
    title: {
        fontSize: FontSize.lg,
        fontWeight: "600",
        color: Colors.textPrimary,
        textAlign: "center",
        marginBottom: Spacing.md,
    },
    grid: {
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: Spacing.sm,
    },
    emojiButton: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: Colors.surface,
        justifyContent: "center",
        alignItems: "center",
    },
    emoji: {
        fontSize: 24,
    },
});
