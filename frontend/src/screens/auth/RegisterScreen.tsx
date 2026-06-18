import React, { useState } from "react";
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    KeyboardAvoidingView,
    Platform,
    Alert,
    ScrollView,
    ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuthStore } from "../../store/authStore";
import { Colors, Spacing, FontSize, BorderRadius } from "../../theme";

export default function RegisterScreen({ navigation }: any) {
    const { register, isLoading, error, clearError } = useAuthStore();
    const [phoneNumber, setPhoneNumber] = useState("");
    const [username, setUsername] = useState("");
    const [displayName, setDisplayName] = useState("");
    const [password, setPassword] = useState("");

    const handleRegister = async () => {
        if (
            !phoneNumber.trim() ||
            !username.trim() ||
            !displayName.trim() ||
            !password.trim()
        ) {
            Alert.alert("Error", "Please fill in all fields");
            return;
        }

        if (password.length < 8) {
            Alert.alert("Error", "Password must be at least 8 characters");
            return;
        }

        try {
            await register({
                phoneNumber: phoneNumber.trim(),
                username: username.trim().toLowerCase(),
                displayName: displayName.trim(),
                password,
            });
        } catch {
            // Error is handled by the store
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                style={{ flex: 1 }}
            >
                <ScrollView
                    contentContainerStyle={styles.content}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* Header */}
                    <View style={styles.header}>
                        <Text style={styles.logo}>🚀</Text>
                        <Text style={styles.title}>Create Account</Text>
                        <Text style={styles.subtitle}>
                            Join the conversation
                        </Text>
                    </View>

                    {/* Form */}
                    <View style={styles.form}>
                        {error && (
                            <View style={styles.errorBox}>
                                <Text style={styles.errorText}>{error}</Text>
                            </View>
                        )}

                        <TextInput
                            style={styles.input}
                            placeholder="Phone number (+1234567890)"
                            placeholderTextColor={Colors.textTertiary}
                            value={phoneNumber}
                            onChangeText={(t) => {
                                setPhoneNumber(t);
                                clearError();
                            }}
                            keyboardType="phone-pad"
                            autoCapitalize="none"
                        />

                        <TextInput
                            style={styles.input}
                            placeholder="Username"
                            placeholderTextColor={Colors.textTertiary}
                            value={username}
                            onChangeText={(t) => {
                                setUsername(t);
                                clearError();
                            }}
                            autoCapitalize="none"
                            autoCorrect={false}
                        />

                        <TextInput
                            style={styles.input}
                            placeholder="Display name"
                            placeholderTextColor={Colors.textTertiary}
                            value={displayName}
                            onChangeText={(t) => {
                                setDisplayName(t);
                                clearError();
                            }}
                        />

                        <TextInput
                            style={styles.input}
                            placeholder="Password (min 8 characters)"
                            placeholderTextColor={Colors.textTertiary}
                            value={password}
                            onChangeText={(t) => {
                                setPassword(t);
                                clearError();
                            }}
                            secureTextEntry
                        />

                        <TouchableOpacity
                            style={[
                                styles.button,
                                isLoading && styles.buttonDisabled,
                            ]}
                            onPress={handleRegister}
                            disabled={isLoading}
                            activeOpacity={0.8}
                        >
                            {isLoading ? (
                                <ActivityIndicator color={Colors.textInverse} />
                            ) : (
                                <Text style={styles.buttonText}>
                                    Create Account
                                </Text>
                            )}
                        </TouchableOpacity>
                    </View>

                    {/* Footer */}
                    <View style={styles.footer}>
                        <Text style={styles.footerText}>
                            Already have an account?{" "}
                        </Text>
                        <TouchableOpacity
                            onPress={() => navigation.navigate("login")}
                        >
                            <Text style={styles.link}>Sign In</Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    content: {
        flexGrow: 1,
        justifyContent: "center",
        paddingHorizontal: Spacing.xxl,
        paddingVertical: Spacing.xxxl,
    },
    header: {
        alignItems: "center",
        marginBottom: Spacing.xxxl,
    },
    logo: {
        fontSize: 48,
        marginBottom: Spacing.lg,
    },
    title: {
        fontSize: FontSize.xxxl,
        fontWeight: "700",
        color: Colors.textPrimary,
        marginBottom: Spacing.xs,
    },
    subtitle: {
        fontSize: FontSize.md,
        color: Colors.textSecondary,
    },
    form: {
        gap: Spacing.md,
    },
    errorBox: {
        backgroundColor: "#FEF2F2",
        borderRadius: BorderRadius.md,
        padding: Spacing.md,
        borderWidth: 1,
        borderColor: Colors.error,
    },
    errorText: {
        color: Colors.error,
        fontSize: FontSize.sm,
        textAlign: "center",
    },
    input: {
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.md,
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.md + 2,
        fontSize: FontSize.md,
        color: Colors.textPrimary,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    button: {
        backgroundColor: Colors.primary,
        borderRadius: BorderRadius.md,
        paddingVertical: Spacing.md + 2,
        alignItems: "center",
        marginTop: Spacing.sm,
    },
    buttonDisabled: {
        opacity: 0.6,
    },
    buttonText: {
        color: Colors.textInverse,
        fontSize: FontSize.lg,
        fontWeight: "600",
    },
    footer: {
        flexDirection: "row",
        justifyContent: "center",
        marginTop: Spacing.xxl,
    },
    footerText: {
        color: Colors.textSecondary,
        fontSize: FontSize.md,
    },
    link: {
        color: Colors.primary,
        fontSize: FontSize.md,
        fontWeight: "600",
    },
});
