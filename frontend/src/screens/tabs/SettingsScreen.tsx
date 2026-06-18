import React from "react";
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Alert,
    Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuthStore } from "../../store/authStore";
import { Colors, Spacing, FontSize, BorderRadius } from "../../theme";

export default function SettingsScreen() {
    const { user, logout } = useAuthStore();

    const handleLogout = () => {
        Alert.alert("Sign Out", "Are you sure you want to sign out?", [
            { text: "Cancel", style: "cancel" },
            {
                text: "Sign Out",
                style: "destructive",
                onPress: () => logout(),
            },
        ]);
    };

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Settings</Text>
            </View>

            {/* Profile Card */}
            <View style={styles.profileCard}>
                {user?.profilePictureUrl ? (
                    <Image
                        source={{ uri: user.profilePictureUrl }}
                        style={styles.avatar}
                    />
                ) : (
                    <View style={[styles.avatar, styles.avatarPlaceholder]}>
                        <Text style={styles.avatarText}>
                            {user?.displayName?.charAt(0)?.toUpperCase() ?? "?"}
                        </Text>
                    </View>
                )}
                <View style={styles.profileInfo}>
                    <Text style={styles.displayName}>
                        {user?.displayName ?? "User"}
                    </Text>
                    <Text style={styles.username}>
                        @{user?.username ?? "username"}
                    </Text>
                </View>
            </View>

            {/* Menu Items */}
            <View style={styles.menu}>
                <MenuItem icon="👤" label="Edit Profile" onPress={() => { }} />
                <MenuItem icon="🔔" label="Notifications" onPress={() => { }} />
                <MenuItem icon="🔒" label="Privacy" onPress={() => { }} />
                <MenuItem icon="💾" label="Storage" onPress={() => { }} />
                <MenuItem icon="❓" label="Help" onPress={() => { }} />
            </View>

            {/* Logout */}
            <TouchableOpacity
                style={styles.logoutButton}
                onPress={handleLogout}
            >
                <Text style={styles.logoutText}>Sign Out</Text>
            </TouchableOpacity>
        </SafeAreaView>
    );
}

function MenuItem({
    icon,
    label,
    onPress,
}: {
    icon: string;
    label: string;
    onPress: () => void;
}) {
    return (
        <TouchableOpacity style={styles.menuItem} onPress={onPress}>
            <Text style={styles.menuIcon}>{icon}</Text>
            <Text style={styles.menuLabel}>{label}</Text>
            <Text style={styles.menuArrow}>›</Text>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    header: {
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
    profileCard: {
        flexDirection: "row",
        alignItems: "center",
        padding: Spacing.lg,
        marginHorizontal: Spacing.lg,
        marginTop: Spacing.lg,
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.lg,
    },
    avatar: {
        width: 56,
        height: 56,
        borderRadius: 28,
    },
    avatarPlaceholder: {
        backgroundColor: Colors.primary,
        justifyContent: "center",
        alignItems: "center",
    },
    avatarText: {
        color: Colors.textInverse,
        fontSize: FontSize.xxl,
        fontWeight: "700",
    },
    profileInfo: {
        marginLeft: Spacing.md,
    },
    displayName: {
        fontSize: FontSize.lg,
        fontWeight: "600",
        color: Colors.textPrimary,
    },
    username: {
        fontSize: FontSize.sm,
        color: Colors.textSecondary,
        marginTop: 2,
    },
    menu: {
        marginTop: Spacing.xxl,
        marginHorizontal: Spacing.lg,
    },
    menuItem: {
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: Spacing.md + 2,
        borderBottomWidth: 1,
        borderBottomColor: Colors.divider,
    },
    menuIcon: {
        fontSize: FontSize.xl,
        width: 32,
    },
    menuLabel: {
        flex: 1,
        fontSize: FontSize.md,
        color: Colors.textPrimary,
        marginLeft: Spacing.sm,
    },
    menuArrow: {
        fontSize: FontSize.xxl,
        color: Colors.textTertiary,
    },
    logoutButton: {
        marginHorizontal: Spacing.lg,
        marginTop: Spacing.xxxl,
        paddingVertical: Spacing.md + 2,
        borderRadius: BorderRadius.md,
        borderWidth: 1,
        borderColor: Colors.error,
        alignItems: "center",
    },
    logoutText: {
        color: Colors.error,
        fontSize: FontSize.md,
        fontWeight: "600",
    },
});
