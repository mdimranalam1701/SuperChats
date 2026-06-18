import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { ActivityIndicator, View } from "react-native";
import { useAuthStore } from "../store/authStore";
import { Colors, FontSize } from "../theme";
import type { RootStackParamList, AuthStackParamList, TabParamList } from "../types";

/* ── Screen Imports ─────────────────────────────────── */
import LoginScreen from "../screens/auth/LoginScreen";
import RegisterScreen from "../screens/auth/RegisterScreen";
import ChatsScreen from "../screens/tabs/ChatsScreen";
import StatusScreen from "../screens/tabs/StatusScreen";
import SettingsScreen from "../screens/tabs/SettingsScreen";
import ChatRoomScreen from "../screens/chat/ChatRoomScreen";
import NewConversationScreen from "../screens/chat/NewConversationScreen";
import SearchScreen from "../screens/chat/SearchScreen";
import MediaGalleryScreen from "../screens/chat/MediaGalleryScreen";
import ThreadViewScreen from "../screens/chat/ThreadViewScreen";

/* ── Icons (simple text-based, swap for SVG later) ── */
import { Text } from "react-native";

const Stack = createNativeStackNavigator<RootStackParamList>();
const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

/* ── Auth Navigator ─────────────────────────────────── */
function AuthNavigator() {
    return (
        <AuthStack.Navigator
            screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: Colors.background },
            }}
        >
            <AuthStack.Screen name="login" component={LoginScreen} />
            <AuthStack.Screen name="register" component={RegisterScreen} />
        </AuthStack.Navigator>
    );
}

/* ── Tab Icons ──────────────────────────────────────── */
function TabIcon({ name, focused }: { name: string; focused: boolean }) {
    const icons: Record<string, string> = {
        chats: "💬",
        status: "🔵",
        settings: "⚙️",
    };
    return (
        <Text style={{ fontSize: focused ? FontSize.xl : FontSize.lg }}>
            {icons[name] ?? "📄"}
        </Text>
    );
}

/* ── Tab Navigator ──────────────────────────────────── */
function TabNavigator() {
    return (
        <Tab.Navigator
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: Colors.primary,
                tabBarInactiveTintColor: Colors.textTertiary,
                tabBarStyle: {
                    backgroundColor: Colors.background,
                    borderTopColor: Colors.border,
                    paddingBottom: 4,
                    height: 56,
                },
                tabBarLabelStyle: {
                    fontSize: FontSize.xs,
                    fontWeight: "600",
                },
            }}
        >
            <Tab.Screen
                name="chats"
                component={ChatsScreen}
                options={{
                    tabBarIcon: ({ focused }) => (
                        <TabIcon name="chats" focused={focused} />
                    ),
                }}
            />
            <Tab.Screen
                name="status"
                component={StatusScreen}
                options={{
                    tabBarIcon: ({ focused }) => (
                        <TabIcon name="status" focused={focused} />
                    ),
                }}
            />
            <Tab.Screen
                name="settings"
                component={SettingsScreen}
                options={{
                    tabBarIcon: ({ focused }) => (
                        <TabIcon name="settings" focused={focused} />
                    ),
                }}
            />
        </Tab.Navigator>
    );
}

/* ── Root Navigator ─────────────────────────────────── */
export default function AppNavigator() {
    const { isAuthenticated, isLoading } = useAuthStore();

    if (isLoading) {
        return (
            <View
                style={{
                    flex: 1,
                    justifyContent: "center",
                    alignItems: "center",
                    backgroundColor: Colors.background,
                }}
            >
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

    return (
        <NavigationContainer>
            <Stack.Navigator screenOptions={{ headerShown: false }}>
                {isAuthenticated ? (
                    <>
                        <Stack.Screen name="(tabs)" component={TabNavigator} />
                        <Stack.Screen
                            name="chat/[id]"
                            component={ChatRoomScreen}
                            options={{
                                headerShown: true,
                                headerBackTitle: "Back",
                                headerTintColor: Colors.primary,
                            }}
                        />
                        <Stack.Screen
                            name="conversation/new"
                            component={NewConversationScreen}
                            options={{
                                headerShown: true,
                                title: "New Chat",
                                headerTintColor: Colors.primary,
                            }}
                        />
                        <Stack.Screen
                            name="search"
                            component={SearchScreen}
                            options={{
                                headerShown: true,
                                title: "Search",
                                headerTintColor: Colors.primary,
                            }}
                        />
                        <Stack.Screen
                            name="media-gallery"
                            component={MediaGalleryScreen}
                            options={{
                                headerShown: true,
                                title: "Media Gallery",
                                headerTintColor: Colors.primary,
                            }}
                        />
                        <Stack.Screen
                            name="thread"
                            component={ThreadViewScreen}
                            options={{
                                headerShown: true,
                                title: "Thread",
                                headerTintColor: Colors.primary,
                            }}
                        />
                    </>
                ) : (
                    <Stack.Screen name="(auth)" component={AuthNavigator} />
                )}
            </Stack.Navigator>
        </NavigationContainer>
    );
}
