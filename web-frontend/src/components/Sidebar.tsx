import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../stores/authStore";
import { useChatStore } from "../stores/chatStore";
import { useMessagesStore } from "../stores/messagesStore";
import { useThemeStore } from "../stores/themeStore";
import { statusApi, StatusGroup, Status } from "../api/status";
import { User } from "../api/auth";
import StatusViewer from "./StatusViewer";
import StatusCreator from "./StatusCreator";
import { format, isToday, isYesterday } from "date-fns";
import clsx from "clsx";

interface Props {
    onNewChat: () => void;
    isMobileOpen?: boolean;
    onMobileClose?: () => void;
}

export default function Sidebar({ onNewChat, isMobileOpen, onMobileClose }: Props) {
    const navigate = useNavigate();
    const { user, logout } = useAuthStore();
    const {
        conversations,
        activeConversationId,
        setActiveConversation,
        fetchConversations,
        isLoading,
    } = useChatStore();
    const { messagesByConversation } = useMessagesStore();
    const { isDark, toggle: toggleDark } = useThemeStore();
    const [searchFilter, setSearchFilter] = useState("");
    const [activeTab, setActiveTab] = useState<"chats" | "status">("chats");

    /* ── Status state ────────────────────────────────── */
    const [ownStatuses, setOwnStatuses] = useState<Status[]>([]);
    const [contactGroups, setContactGroups] = useState<StatusGroup[]>([]);
    const [statusLoading, setStatusLoading] = useState(false);
    const [viewingGroup, setViewingGroup] = useState<StatusGroup | { user: User; statuses: Status[] } | null>(null);
    const [allViewingGroups, setAllViewingGroups] = useState<(StatusGroup | { user: User; statuses: Status[] })[]>([]);
    const [showCreator, setShowCreator] = useState(false);

    const fetchStatusFeed = async () => {
        setStatusLoading(true);
        try {
            const { data } = await statusApi.getFeed();
            setOwnStatuses(data.data.own);
            setContactGroups(data.data.contacts);
        } catch {
            // Silent fail
        } finally {
            setStatusLoading(false);
        }
    };

    useEffect(() => {
        if (activeTab === "status") {
            fetchStatusFeed();
        }
    }, [activeTab]);

    const getOtherParticipant = (conv: any) => {
        if (conv.isGroupChat) return null;
        return conv.participants.find((p: any) => p._id !== user?._id);
    };

    const getConversationName = (conv: any) => {
        if (conv.isGroupChat) return conv.groupName || "Group Chat";
        const other = getOtherParticipant(conv);
        return other?.displayName || other?.username || "Unknown";
    };

    const getAvatarLetter = (conv: any) => {
        const name = getConversationName(conv);
        return name.charAt(0).toUpperCase();
    };

    const getStatusColor = (conv: any) => {
        if (conv.isGroupChat) return "";
        const other = getOtherParticipant(conv);
        if (!other) return "";
        switch (other.status) {
            case "online":
                return "bg-wa-teal-light";
            case "away":
                return "bg-yellow-500";
            default:
                return "bg-gray-400";
        }
    };

    /* ── Unread count (messages not sent by user & not read) ── */
    const getUnreadCount = (convId: string): number => {
        const msgs = messagesByConversation[convId] || [];
        return msgs.filter(
            (m) =>
                (typeof m.senderId === "string" ? m.senderId : m.senderId._id) !==
                user?._id && !m.readBy?.includes(user?._id || "")
        ).length;
    };

    /* ── Filter conversations by search ── */
    const filteredConversations = searchFilter.trim()
        ? conversations.filter((c) =>
            getConversationName(c).toLowerCase().includes(searchFilter.toLowerCase())
        )
        : conversations;

    const formatTimestamp = (ts: string) => {
        const d = new Date(ts);
        if (isToday(d)) return format(d, "HH:mm");
        if (isYesterday(d)) return "Yesterday";
        return format(d, "dd/MM/yyyy");
    };

    return (
        <div
            className={clsx(
                "h-full flex flex-col border-r border-wa-border bg-white",
                "w-full md:w-[380px] md:min-w-[320px]",
                isMobileOpen ? "fixed inset-0 z-50 md:relative" : "hidden md:flex"
            )}
        >
            {/* Header */}
            <div className="px-4 py-3 border-b border-wa-border/50 bg-wa-header-bg">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        {/* Mobile close */}
                        {onMobileClose && (
                            <button
                                onClick={onMobileClose}
                                className="md:hidden p-1 text-wa-text-secondary"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        )}
                        <button
                            onClick={() => navigate("/profile")}
                            className="w-10 h-10 rounded-full bg-wa-teal flex items-center justify-center text-white font-semibold hover:ring-2 hover:ring-wa-teal-light/30 transition-all overflow-hidden"
                        >
                            {user?.profilePictureUrl ? (
                                <img
                                    src={user.profilePictureUrl}
                                    alt=""
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                user?.displayName?.charAt(0).toUpperCase() || "U"
                            )}
                        </button>
                        <div className="min-w-0">
                            <h2 className="font-semibold text-wa-text-primary text-sm truncate">
                                {user?.displayName}
                            </h2>
                            <p className="text-xs text-wa-text-secondary truncate">
                                @{user?.username}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-1">
                        <button
                            onClick={onNewChat}
                            title="New Chat"
                            className="p-2 rounded-lg hover:bg-wa-panel-bg transition-colors text-wa-text-secondary hover:text-wa-teal"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                        </button>
                        <button
                            onClick={() => navigate("/profile")}
                            title="Profile"
                            className="p-2 rounded-lg hover:bg-wa-panel-bg transition-colors text-wa-text-secondary hover:text-wa-teal"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                        </button>
                        <button
                            onClick={logout}
                            title="Logout"
                            className="p-2 rounded-lg hover:bg-red-50 transition-colors text-wa-text-secondary hover:text-red-500"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                            </svg>
                        </button>
                        <button
                            onClick={toggleDark}
                            title={isDark ? "Light Mode" : "Dark Mode"}
                            className="p-2 rounded-lg hover:bg-wa-panel-bg transition-colors text-wa-text-secondary hover:text-wa-teal"
                        >
                            {isDark ? (
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                                </svg>
                            ) : (
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                                </svg>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            {/* Tab switcher */}
            <div className="flex border-b border-wa-border/50">
                <button
                    onClick={() => setActiveTab("chats")}
                    className={clsx(
                        "flex-1 py-2.5 text-xs font-semibold uppercase tracking-wider transition-colors relative",
                        activeTab === "chats"
                            ? "text-wa-teal"
                            : "text-wa-text-secondary hover:text-wa-text-primary"
                    )}
                >
                    Chats
                    {activeTab === "chats" && (
                        <span className="absolute bottom-0 left-1/4 right-1/4 h-[3px] bg-wa-teal rounded-t-full" />
                    )}
                </button>
                <button
                    onClick={() => setActiveTab("status")}
                    className={clsx(
                        "flex-1 py-2.5 text-xs font-semibold uppercase tracking-wider transition-colors relative",
                        activeTab === "status"
                            ? "text-wa-teal"
                            : "text-wa-text-secondary hover:text-wa-text-primary"
                    )}
                >
                    Status
                    {activeTab === "status" && (
                        <span className="absolute bottom-0 left-1/4 right-1/4 h-[3px] bg-wa-teal rounded-t-full" />
                    )}
                    {contactGroups.some((g) => g.hasUnviewed) && activeTab !== "status" && (
                        <span className="absolute top-1.5 right-[30%] w-2 h-2 bg-wa-teal-light rounded-full" />
                    )}
                </button>
            </div>

            {/* Search (only in chats tab) */}
            {activeTab === "chats" && (
                <div className="px-3 py-2">
                    <div className="relative">
                        <svg
                            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-wa-text-light"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <input
                            type="text"
                            placeholder="Search conversations..."
                            value={searchFilter}
                            onChange={(e) => setSearchFilter(e.target.value)}
                            className="w-full pl-9 pr-4 py-2 rounded-lg bg-wa-panel-bg text-sm outline-none focus:ring-2 focus:ring-wa-teal-light/20"
                        />
                    </div>
                </div>
            )}

            {/* Status Tab Content */}
            {activeTab === "status" && (
                <div className="flex-1 overflow-y-auto">
                    {/* My Status */}
                    <div className="px-3 py-2">
                        <button
                            onClick={() => setShowCreator(true)}
                            className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-wa-panel-bg transition-colors"
                        >
                            <div className="relative">
                                {user?.profilePictureUrl ? (
                                    <img
                                        src={user.profilePictureUrl}
                                        alt=""
                                        className="w-12 h-12 rounded-full object-cover"
                                    />
                                ) : (
                                    <div className="w-12 h-12 rounded-full bg-wa-teal flex items-center justify-center text-white font-semibold">
                                        {user?.displayName?.charAt(0).toUpperCase() || "U"}
                                    </div>
                                )}
                                <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-wa-teal-light border-2 border-white flex items-center justify-center">
                                    <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 4v16m8-8H4" />
                                    </svg>
                                </div>
                            </div>
                            <div className="text-left min-w-0">
                                <p className="font-medium text-sm text-wa-text-primary">My Status</p>
                                <p className="text-xs text-wa-text-secondary">
                                    {ownStatuses.length > 0
                                        ? `${ownStatuses.length} status${ownStatuses.length > 1 ? "es" : ""} active`
                                        : "Tap to add status update"}
                                </p>
                            </div>
                        </button>
                    </div>

                    {/* Recent Updates */}
                    {statusLoading ? (
                        <div className="flex items-center justify-center h-32">
                            <div className="animate-spin w-6 h-6 border-2 border-wa-teal border-t-transparent rounded-full" />
                        </div>
                    ) : contactGroups.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-40 gap-2 px-4">
                            <svg className="w-16 h-16 text-wa-text-light/30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <p className="text-sm text-wa-text-secondary font-medium">No status updates</p>
                            <p className="text-xs text-wa-text-light text-center">
                                Status updates from your contacts will appear here
                            </p>
                        </div>
                    ) : (
                        <>
                            <p className="px-5 py-2 text-[11px] font-semibold text-wa-text-secondary uppercase tracking-wider">
                                Recent Updates
                            </p>
                            {contactGroups.map((group) => (
                                <button
                                    key={group.user._id}
                                    onClick={() => {
                                        setAllViewingGroups([group]);
                                        setViewingGroup(group);
                                    }}
                                    className="w-full flex items-center gap-3 px-5 py-2.5 hover:bg-wa-panel-bg transition-colors"
                                >
                                    <div className="relative">
                                        <div
                                            className={clsx(
                                                "w-12 h-12 rounded-full p-[2px]",
                                                group.hasUnviewed
                                                    ? "bg-gradient-to-tr from-wa-teal to-wa-teal-light"
                                                    : "bg-gray-300"
                                            )}
                                        >
                                            {group.user.profilePictureUrl ? (
                                                <img
                                                    src={group.user.profilePictureUrl}
                                                    alt=""
                                                    className="w-full h-full rounded-full object-cover border-2 border-white"
                                                />
                                            ) : (
                                                <div className="w-full h-full rounded-full bg-wa-teal flex items-center justify-center text-white font-semibold text-sm border-2 border-white">
                                                    {group.user.displayName?.charAt(0).toUpperCase()}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    <div className="text-left min-w-0 flex-1">
                                        <p className={clsx(
                                            "text-sm truncate",
                                            group.hasUnviewed ? "font-semibold text-wa-text-primary" : "font-medium text-wa-text-secondary"
                                        )}>
                                            {group.user.displayName}
                                        </p>
                                        <p className="text-xs text-wa-text-light">
                                            {format(new Date(group.statuses[group.statuses.length - 1].createdAt), "h:mm a")}
                                            {group.statuses.length > 1 && ` · ${group.statuses.length} updates`}
                                        </p>
                                    </div>
                                </button>
                            ))}
                        </>
                    )}
                </div>
            )}

            {/* Chat List (only in chats tab) */}
            {activeTab === "chats" && (
                <div className="flex-1 overflow-y-auto">
                    {isLoading && conversations.length === 0 ? (
                        <div className="flex items-center justify-center h-32">
                            <div className="animate-spin w-6 h-6 border-2 border-wa-teal border-t-transparent rounded-full" />
                        </div>
                    ) : conversations.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-32 text-wa-text-secondary">
                            <svg className="w-12 h-12 mb-2 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                            </svg>
                            <p className="text-sm">No conversations yet</p>
                            <button
                                onClick={onNewChat}
                                className="text-wa-teal text-sm mt-1 hover:underline"
                            >
                                Start a new chat
                            </button>
                        </div>
                    ) : (
                        filteredConversations.map((conv) => {
                            const isActive = conv._id === activeConversationId;
                            const other = getOtherParticipant(conv);
                            const statusColor = getStatusColor(conv);
                            const unread = getUnreadCount(conv._id);

                            return (
                                <button
                                    key={conv._id}
                                    onClick={() => setActiveConversation(conv._id)}
                                    className={clsx(
                                        "w-full px-4 py-3 flex items-center gap-3 hover:bg-wa-panel-bg/80 transition-colors text-left",
                                        isActive && "bg-wa-teal/10 border-l-2 border-wa-teal"
                                    )}
                                >
                                    {/* Avatar */}
                                    <div className="relative flex-shrink-0">
                                        <div
                                            className={clsx(
                                                "w-12 h-12 rounded-full flex items-center justify-center text-white font-semibold text-lg overflow-hidden",
                                                conv.isGroupChat ? "bg-blue-500" : "bg-wa-teal"
                                            )}
                                        >
                                            {conv.isGroupChat ? (
                                                conv.groupAvatarUrl ? (
                                                    <img src={conv.groupAvatarUrl} alt="" className="w-full h-full object-cover" />
                                                ) : (
                                                    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                                                        <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
                                                    </svg>
                                                )
                                            ) : getOtherParticipant(conv)?.profilePictureUrl ? (
                                                <img
                                                    src={getOtherParticipant(conv)!.profilePictureUrl!}
                                                    alt=""
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                getAvatarLetter(conv)
                                            )}
                                        </div>
                                        {statusColor && (
                                            <span
                                                className={clsx(
                                                    "absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-white",
                                                    statusColor
                                                )}
                                            />
                                        )}
                                    </div>

                                    {/* Content */}
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between">
                                            <h3 className="font-medium text-sm text-wa-text-primary truncate">
                                                {getConversationName(conv)}
                                            </h3>
                                            <div className="flex items-center gap-1.5 flex-shrink-0 ml-2">
                                                {conv.lastMessage?.timestamp && (
                                                    <span className="text-xs text-wa-text-light">
                                                        {formatTimestamp(conv.lastMessage.timestamp)}
                                                    </span>
                                                )}
                                                {unread > 0 && !isActive && (
                                                    <span className="min-w-[20px] h-5 px-1.5 bg-wa-unread text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                                                        {unread > 99 ? "99+" : unread}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <p className="text-xs text-wa-text-secondary truncate mt-0.5">
                                            {conv.lastMessage?.text || "No messages yet"}
                                        </p>
                                    </div>
                                </button>
                            );
                        })
                    )}
                </div>
            )}

            {/* Status overlays */}
            {viewingGroup && (
                <StatusViewer
                    initialGroup={viewingGroup}
                    allGroups={allViewingGroups}
                    onClose={() => setViewingGroup(null)}
                />
            )}
            {showCreator && (
                <StatusCreator
                    onClose={() => setShowCreator(false)}
                    onCreated={() => {
                        fetchStatusFeed();
                        setShowCreator(false);
                    }}
                />
            )}
        </div>
    );
}
