import React, { useEffect } from "react";
import { View, Text, StyleSheet } from "react-native";
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withRepeat,
    withTiming,
    withDelay,
    Easing,
} from "react-native-reanimated";
import { Colors, Spacing, FontSize, BorderRadius } from "../theme";

function AnimatedDot({ delay }: { delay: number }) {
    const opacity = useSharedValue(0.3);

    useEffect(() => {
        opacity.value = withDelay(
            delay,
            withRepeat(
                withTiming(1, { duration: 400, easing: Easing.ease }),
                -1,
                true
            )
        );
    }, []);

    const animatedStyle = useAnimatedStyle(() => ({
        opacity: opacity.value,
        transform: [{ scale: 0.8 + opacity.value * 0.2 }],
    }));

    return <Animated.View style={[styles.dot, animatedStyle]} />;
}

export default function TypingIndicator() {
    return (
        <View style={styles.container}>
            <View style={styles.bubble}>
                <Text style={styles.text}>typing</Text>
                <View style={styles.dots}>
                    <AnimatedDot delay={0} />
                    <AnimatedDot delay={200} />
                    <AnimatedDot delay={400} />
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: "row",
        justifyContent: "flex-start",
        marginVertical: Spacing.xs,
    },
    bubble: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: Colors.bubbleReceived,
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm,
        borderRadius: BorderRadius.lg,
        borderBottomLeftRadius: 4,
    },
    text: {
        fontSize: FontSize.sm,
        color: Colors.textSecondary,
        fontStyle: "italic",
        marginRight: Spacing.xs,
    },
    dots: {
        flexDirection: "row",
        gap: 4,
    },
    dot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: Colors.textTertiary,
    },
});
