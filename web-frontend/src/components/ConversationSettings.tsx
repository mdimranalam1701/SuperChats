import { useState } from "react";
import { Conversation } from "../api/conversations";
import { conversationsApi } from "../api/conversations";
import { usersApi } from "../api/users";
import { useAuthStore } from "../stores/authStore";
import { useChatStore } from "../stores/chatStore";
import { User } from "../api/auth";
import toast from "react-hot-toast";

interface Props {
    conversation: Conversation;
    onClose: () => void;
}

export default function ConversationSettings({ conversation, onClose }: Props) {
    const { user } = useAuthStore();
    const { fetchConversations } = useChatStore();
    const [groupName, setGroupName] = useState(conversation.groupName || "");
    const [isEditing, setIsEditing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState<User[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [disappearingExpiry, setDisappearingExpiry] = useState(
        conversation.disappearingMessageExpiry || 0
    );

    const isAdmin = conversation.admins?.includes(user?._id || "");

    const handleUpdateName = async () => {
        if (!groupName.trim()) return;
        setIsSaving(true);
        try {
            await conversationsApi.updateConversation(conversation._id, {
                groupName: groupName.trim(),
            });
            toast.success("Group name updated");
            fetchConversations();
            setIsEditing(false);
        } catch {
            toast.error("Failed to update group name");
        } finally {
            setIsSaving(false);
        }
    };

    const handleSearchUsers = async (q: string) => {
        setSearchQuery(q);
        if (!q.trim()) {
            setSearchResults([]);
            return;
        }
        setIsSearching(true);
        try {
            const { data } = await usersApi.searchUsers(q);
            setSearchResults(
                data.data.filter(
                    (u) => !conversation.participants.some((p) => p._id === u._id)
                )
            );
        } catch {
            setSearchResults([]);
        } finally {
            setIsSearching(false);
        }
    };

    const handleAddParticipant = async (userId: string) => {
        try {
            await conversationsApi.addParticipants(conversation._id, [userId]);
            toast.success("Participant added");
            fetchConversations();
            setSearchQuery("");
            setSearchResults([]);
        } catch {
            toast.error("Failed to add participant");
        }
    };

    const handleRemoveParticipant = async (userId: string) => {
        const isLeaving = userId === user?._id;
        const msg = isLeaving ? "Leave this group?" : "Remove this member?";
        if (!confirm(msg)) return;

        try {
            await conversationsApi.removeParticipant(conversation._id, userId);
            toast.success(isLeaving ? "Left group" : "Member removed");
            fetchConversations();
            if (isLeaving) onClose();
        } catch (err: any) {
            toast.error(err.response?.data?.error || "Failed");
        }
    };

    const handleUpdateDisappearing = async (seconds: number) => {
        try {
            await conversationsApi.updateConversation(conversation._id, {
                disappearingMessageExpiry: seconds,
            });
            setDisappearingExpiry(seconds);
            toast.success(
                seconds === 0
                    ? "Disappearing messages disabled"
                    : `Messages will disappear after ${seconds}s`
            );
        } catch {
            toast.error("Failed to update setting");
        }
    };

    return (
        <div className="fixed right-0 top-0 bottom-0 w-[380px] bg-white border-l border-wa-border shadow-xl z-40 flex flex-col animate-slide-in">
            {/* Header */}
            <div className="px-4 py-3 border-b border-wa-border/50 flex items-center justify-between">
                <h3 className="font-semibold text-wa-text-primary">Group Settings</h3>
                <button
                    onClick={onClose}
                    className="p-1 rounded-lg hover:bg-wa-panel-bg text-wa-text-secondary"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>

            <div className="flex-1 overflow-y-auto">
                {/* Group Avatar & Name */}
                <div className="px-4 py-6 text-center border-b border-wa-border/30">
                    <div className="w-20 h-20 rounded-full bg-blue-500 flex items-center justify-center text-white text-2xl font-bold mx-auto mb-3">
                        {conversation.groupName?.charAt(0).toUpperCase() || "G"}
                    </div>

                    {isEditing ? (
                        <div className="flex items-center gap-2 justify-center">
                            <input
                                type="text"
                                value={groupName}
                                onChange={(e) => setGroupName(e.target.value)}
                                onKeyDown={(e) => e.key === "Enter" && handleUpdateName()}
                                className="px-3 py-1.5 rounded-lg border border-wa-border focus:border-wa-teal-light outline-none text-sm text-center"
                                maxLength={50}
                                autoFocus
                            />
                            <button
                                onClick={handleUpdateName}
                                disabled={isSaving}
                                className="px-3 py-1.5 bg-wa-teal text-white rounded-lg text-xs"
                            >
                                {isSaving ? "..." : "Save"}
                            </button>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2 justify-center">
                            <h4 className="font-semibold text-wa-text-primary">
                                {conversation.groupName || "Group Chat"}
                            </h4>
                            {isAdmin && (
                                <button
                                    onClick={() => setIsEditing(true)}
                                    className="p-1 text-wa-text-light hover:text-wa-teal"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                    </svg>
                                </button>
                            )}
                        </div>
                    )}
                    <p className="text-xs text-wa-text-secondary mt-1">
                        {conversation.participants.length} members
                    </p>
                </div>

                {/* Disappearing messages */}
                <div className="px-4 py-3 border-b border-wa-border/30">
                    <h5 className="text-xs font-medium text-wa-text-secondary uppercase tracking-wider mb-2">
                        Disappearing Messages
                    </h5>
                    <div className="flex flex-wrap gap-2">
                        {[
                            { label: "Off", value: 0 },
                            { label: "30s", value: 30 },
                            { label: "5m", value: 300 },
                            { label: "1h", value: 3600 },
                            { label: "24h", value: 86400 },
                        ].map((opt) => (
                            <button
                                key={opt.value}
                                onClick={() => handleUpdateDisappearing(opt.value)}
                                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${disappearingExpiry === opt.value
                                        ? "bg-wa-teal text-white"
                                        : "bg-wa-panel-bg text-wa-text-secondary hover:bg-wa-panel-bg-dark"
                                    }`}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Add member (admin only) */}
                {isAdmin && (
                    <div className="px-4 py-3 border-b border-wa-border/30">
                        <h5 className="text-xs font-medium text-wa-text-secondary uppercase tracking-wider mb-2">
                            Add Member
                        </h5>
                        <div className="relative">
                            <input
                                type="text"
                                placeholder="Search users..."
                                value={searchQuery}
                                onChange={(e) => handleSearchUsers(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-wa-panel-bg text-sm outline-none focus:ring-2 focus:ring-wa-teal-light/20"
                            />
                            {isSearching && (
                                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                    <div className="animate-spin w-4 h-4 border-2 border-wa-teal border-t-transparent rounded-full" />
                                </div>
                            )}
                        </div>
                        {searchResults.length > 0 && (
                            <div className="mt-2 space-y-1 max-h-40 overflow-y-auto">
                                {searchResults.map((u) => (
                                    <button
                                        key={u._id}
                                        onClick={() => handleAddParticipant(u._id)}
                                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-wa-panel-bg transition-colors text-left"
                                    >
                                        <div className="w-8 h-8 rounded-full bg-wa-teal flex items-center justify-center text-white text-xs font-semibold">
                                            {u.displayName?.charAt(0).toUpperCase()}
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-sm font-medium text-wa-text-primary truncate">{u.displayName}</p>
                                            <p className="text-xs text-wa-text-secondary truncate">@{u.username}</p>
                                        </div>
                                        <svg className="w-5 h-5 text-wa-teal ml-auto flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                        </svg>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* Members list */}
                <div className="px-4 py-3">
                    <h5 className="text-xs font-medium text-wa-text-secondary uppercase tracking-wider mb-2">
                        Members ({conversation.participants.length})
                    </h5>
                    <div className="space-y-1">
                        {conversation.participants.map((p) => {
                            const isUserAdmin = conversation.admins?.includes(p._id);
                            const isSelf = p._id === user?._id;

                            return (
                                <div
                                    key={p._id}
                                    className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-wa-panel-bg/50"
                                >
                                    <div className="relative">
                                        <div className="w-10 h-10 rounded-full bg-wa-teal flex items-center justify-center text-white font-semibold text-sm">
                                            {p.profilePictureUrl ? (
                                                <img
                                                    src={p.profilePictureUrl}
                                                    alt=""
                                                    className="w-full h-full rounded-full object-cover"
                                                />
                                            ) : (
                                                p.displayName?.charAt(0).toUpperCase()
                                            )}
                                        </div>
                                        {p.status === "online" && (
                                            <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white" />
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-1.5">
                                            <p className="text-sm font-medium text-wa-text-primary truncate">
                                                {p.displayName}
                                                {isSelf && (
                                                    <span className="text-wa-text-light ml-1">(You)</span>
                                                )}
                                            </p>
                                            {isUserAdmin && (
                                                <span className="px-1.5 py-0.5 bg-wa-teal/10 text-wa-teal text-[10px] rounded font-medium">
                                                    Admin
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-xs text-wa-text-secondary truncate">
                                            @{p.username}
                                        </p>
                                    </div>
                                    {isAdmin && !isSelf && (
                                        <button
                                            onClick={() => handleRemoveParticipant(p._id)}
                                            className="p-1.5 text-wa-text-light hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors"
                                            title="Remove member"
                                        >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                            </svg>
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Leave group */}
                <div className="px-4 py-4 border-t border-wa-border/30">
                    <button
                        onClick={() => handleRemoveParticipant(user!._id)}
                        className="w-full py-2.5 text-red-500 hover:bg-red-50 rounded-xl transition-colors text-sm font-medium"
                    >
                        Leave Group
                    </button>
                </div>
            </div>
        </div>
    );
}
