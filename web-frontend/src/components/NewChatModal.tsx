import { useState, useEffect } from "react";
import { usersApi } from "../api/users";
import { useChatStore } from "../stores/chatStore";
import { User } from "../api/auth";

interface Props {
    isOpen: boolean;
    onClose: () => void;
}

export default function NewChatModal({ isOpen, onClose }: Props) {
    const { createConversation, setActiveConversation } = useChatStore();
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState<User[]>([]);
    const [selectedUsers, setSelectedUsers] = useState<User[]>([]);
    const [isGroup, setIsGroup] = useState(false);
    const [groupName, setGroupName] = useState("");
    const [isSearching, setIsSearching] = useState(false);
    const [isCreating, setIsCreating] = useState(false);

    useEffect(() => {
        if (!searchQuery.trim()) {
            setSearchResults([]);
            return;
        }
        const timer = setTimeout(async () => {
            setIsSearching(true);
            try {
                const { data } = await usersApi.searchUsers(searchQuery);
                setSearchResults(data.data.filter((u) => !selectedUsers.some((s) => s._id === u._id)));
            } catch {
                setSearchResults([]);
            } finally {
                setIsSearching(false);
            }
        }, 300);
        return () => clearTimeout(timer);
    }, [searchQuery, selectedUsers]);

    const toggleUser = (user: User) => {
        setSelectedUsers((prev) =>
            prev.some((u) => u._id === user._id)
                ? prev.filter((u) => u._id !== user._id)
                : [...prev, user]
        );
    };

    const handleCreate = async () => {
        if (selectedUsers.length === 0) return;
        setIsCreating(true);
        try {
            const conv = await createConversation({
                participantIds: selectedUsers.map((u) => u._id),
                isGroupChat: isGroup,
                groupName: isGroup ? groupName : undefined,
            });
            setActiveConversation(conv._id);
            onClose();
            setSelectedUsers([]);
            setSearchQuery("");
            setIsGroup(false);
            setGroupName("");
        } catch (err) {
            console.error("Failed to create conversation:", err);
        } finally {
            setIsCreating(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 animate-fade-in">
            <div className="bg-white rounded-2xl w-full max-w-md mx-4 shadow-2xl animate-slide-in">
                {/* Header */}
                <div className="px-6 py-4 border-b border-wa-border/50">
                    <div className="flex items-center justify-between">
                        <h2 className="text-lg font-semibold text-wa-text-primary">New Chat</h2>
                        <button
                            onClick={onClose}
                            className="p-1 rounded-lg hover:bg-wa-panel-bg text-wa-text-secondary"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                </div>

                <div className="p-6 space-y-4">
                    {/* Group toggle */}
                    <label className="flex items-center gap-2 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={isGroup}
                            onChange={(e) => setIsGroup(e.target.checked)}
                            className="w-4 h-4 text-wa-teal rounded focus:ring-wa-teal"
                        />
                        <span className="text-sm text-wa-text-primary">Create group chat</span>
                    </label>

                    {/* Group name */}
                    {isGroup && (
                        <input
                            type="text"
                            placeholder="Group name"
                            value={groupName}
                            onChange={(e) => setGroupName(e.target.value)}
                            className="w-full px-4 py-2.5 rounded-xl border border-wa-border focus:border-wa-teal-light focus:ring-2 focus:ring-wa-teal-light/20 outline-none text-sm"
                            maxLength={50}
                        />
                    )}

                    {/* Selected users */}
                    {selectedUsers.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                            {selectedUsers.map((u) => (
                                <span
                                    key={u._id}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-wa-teal/10 text-wa-teal rounded-full text-xs"
                                >
                                    {u.displayName}
                                    <button
                                        onClick={() => toggleUser(u)}
                                        className="hover:text-wa-teal-dark"
                                    >
                                        ×
                                    </button>
                                </span>
                            ))}
                        </div>
                    )}

                    {/* Search */}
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
                            placeholder="Search users by name or username..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-wa-border focus:border-wa-teal-light focus:ring-2 focus:ring-wa-teal-light/20 outline-none text-sm"
                            autoFocus
                        />
                    </div>

                    {/* Results */}
                    <div className="max-h-60 overflow-y-auto space-y-1">
                        {isSearching ? (
                            <div className="flex items-center justify-center py-4">
                                <div className="animate-spin w-5 h-5 border-2 border-wa-teal border-t-transparent rounded-full" />
                            </div>
                        ) : searchResults.length > 0 ? (
                            searchResults.map((user) => {
                                const isSelected = selectedUsers.some((u) => u._id === user._id);
                                return (
                                    <button
                                        key={user._id}
                                        onClick={() => toggleUser(user)}
                                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors text-left ${isSelected
                                                ? "bg-wa-teal/10"
                                                : "hover:bg-wa-panel-bg"
                                            }`}
                                    >
                                        <div className="w-10 h-10 rounded-full bg-wa-teal flex items-center justify-center text-white font-semibold text-sm">
                                            {user.displayName?.charAt(0).toUpperCase()}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-wa-text-primary truncate">
                                                {user.displayName}
                                            </p>
                                            <p className="text-xs text-wa-text-secondary truncate">
                                                @{user.username}
                                            </p>
                                        </div>
                                        {isSelected && (
                                            <svg className="w-5 h-5 text-wa-teal" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                            </svg>
                                        )}
                                    </button>
                                );
                            })
                        ) : searchQuery.length > 0 ? (
                            <p className="text-center text-sm text-wa-text-secondary py-4">
                                No users found
                            </p>
                        ) : null}
                    </div>

                    {/* Create button */}
                    <button
                        onClick={handleCreate}
                        disabled={selectedUsers.length === 0 || isCreating}
                        className="w-full py-3 bg-wa-teal hover:bg-wa-teal-dark text-white font-semibold rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isCreating
                            ? "Creating..."
                            : selectedUsers.length === 0
                                ? "Select users to chat with"
                                : isGroup
                                    ? `Create Group (${selectedUsers.length + 1} members)`
                                    : `Start Chat with ${selectedUsers[0]?.displayName}`}
                    </button>
                </div>
            </div>
        </div>
    );
}
