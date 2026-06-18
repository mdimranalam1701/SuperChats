import { useState, FormEvent, useRef, useEffect } from "react";
import { useChatStore } from "../stores/chatStore";
import { useAuthStore } from "../stores/authStore";
import { useMessagesStore } from "../stores/messagesStore";
import { getSocket } from "../services/socket";
import { messagesApi } from "../api/messages";
import { mediaApi } from "../api/media";
import { smartReplyApi } from "../api/smartReply";
import { searchApi } from "../api/search";
import toast from "react-hot-toast";
import MessageBubble from "./MessageBubble";
import ThreadPanel from "./ThreadPanel";
import MediaGallery from "./MediaGallery";
import SearchPanel from "./SearchPanel";
import SmartReplyBar from "./SmartReplyBar";
import EmojiPicker from "./EmojiPicker";
import ConversationSettings from "./ConversationSettings";
import UserProfile from "./UserProfile";
import MediaPreview from "./MediaPreview";
import clsx from "clsx";

export default function ChatWindow() {
    const { activeConversation, activeConversationId, typingUsers } =
        useChatStore();
    const { user } = useAuthStore();
    const {
        messagesByConversation,
        hasMoreByConversation,
        isLoading,
        fetchMessages,
        replyingTo,
        setReplyingTo,
        threadParent,
        setThreadParent,
        smartReplies,
        setSmartReplies,
    } = useMessagesStore();

    const [messageText, setMessageText] = useState("");
    const [isSending, setIsSending] = useState(false);
    const [showSearch, setShowSearch] = useState(false);
    const [showGallery, setShowGallery] = useState(false);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [showSettings, setShowSettings] = useState(false);
    const [showProfile, setShowProfile] = useState(false);
    const [profileUserId, setProfileUserId] = useState<string | null>(null);
    const [replyToData, setReplyToData] = useState<any>(null);
    const [previewFile, setPreviewFile] = useState<File | null>(null);
    const [isSendingMedia, setIsSendingMedia] = useState(false);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const messagesContainerRef = useRef<HTMLDivElement>(null);
    const typingTimeoutRef = useRef<ReturnType<typeof setTimeout>>();

    const messages = activeConversationId
        ? messagesByConversation[activeConversationId] || []
        : [];
    const hasMore = activeConversationId
        ? hasMoreByConversation[activeConversationId] || false
        : false;
    const isConvLoading = activeConversationId
        ? isLoading[activeConversationId] || false
        : false;

    const typingInConv = activeConversationId
        ? typingUsers[activeConversationId] || []
        : [];
    const isSomeoneTyping = typingInConv.length > 0;

    // Fetch messages when conversation changes
    useEffect(() => {
        if (activeConversationId) {
            fetchMessages(activeConversationId);
            setThreadParent(null);
            setShowSearch(false);
            setShowGallery(false);
            // Fetch smart replies
            smartReplyApi
                .getSmartReplies(activeConversationId)
                .then((res) => setSmartReplies(res.data.data.suggestions))
                .catch(() => { });
        }
    }, [activeConversationId]);

    // Auto-scroll to bottom
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages.length]);

    // Handle typing indicator
    const handleTyping = () => {
        if (!activeConversationId) return;
        const socket = getSocket();
        if (!socket) return;

        socket.emit("typing_indicator", {
            conversationId: activeConversationId,
            isTyping: true,
        });

        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => {
            socket.emit("typing_indicator", {
                conversationId: activeConversationId,
                isTyping: false,
            });
        }, 2000);
    };

    // Mark messages as read
    useEffect(() => {
        if (!activeConversationId || !user) return;
        const unreadIds = messages
            .filter(
                (m) =>
                    typeof m.senderId === "string"
                        ? m.senderId !== user._id
                        : m.senderId._id !== user._id
            )
            .filter((m) => m.status !== "read" && !m.readBy?.includes(user._id))
            .map((m) => m._id);

        if (unreadIds.length > 0) {
            const socket = getSocket();
            socket?.emit("mark_read", {
                conversationId: activeConversationId,
                messageIds: unreadIds,
            });
        }
    }, [messages, activeConversationId, user]);

    const handleSendMessage = async (e: FormEvent) => {
        e.preventDefault();
        if (!messageText.trim() || !activeConversationId || isSending) return;

        setIsSending(true);
        const socket = getSocket();

        const payload: any = {
            conversationId: activeConversationId,
            messageType: "text",
            body: messageText.trim(),
        };

        if (replyToData) {
            payload.replyTo = {
                messageId: replyToData._id,
                body: replyToData.body,
                senderName:
                    typeof replyToData.senderId === "string"
                        ? "User"
                        : replyToData.senderId.displayName,
                messageType: replyToData.messageType,
            };
        }

        if (socket?.connected) {
            socket.emit("send_message", payload, (response) => {
                setIsSending(false);
                if (response.success) {
                    setMessageText("");
                    setReplyToData(null);
                    setReplyingTo(null);
                }
            });
        } else {
            // REST fallback
            try {
                await messagesApi.sendMessage(payload);
                setMessageText("");
                setReplyToData(null);
                setReplyingTo(null);
            } catch (err) {
                console.error("Failed to send message:", err);
            } finally {
                setIsSending(false);
            }
        }
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !activeConversationId) return;
        e.target.value = "";
        setPreviewFile(file);
    };

    const handleSendMedia = async (caption: string) => {
        if (!previewFile || !activeConversationId) return;

        setIsSendingMedia(true);
        const toastId = toast.loading(`Uploading ${previewFile.name}...`);

        try {
            let messageType = "file";
            if (previewFile.type.startsWith("image/")) messageType = "image";
            else if (previewFile.type.startsWith("video/")) messageType = "video";
            else if (previewFile.type.startsWith("audio/")) messageType = "audio";

            // Try Cloudinary direct upload via backend
            let publicUrl: string;
            try {
                publicUrl = await mediaApi.directUpload(previewFile, "media");
            } catch {
                const mediaType = messageType === "file" ? "message" : "message";
                const { data } = await mediaApi.getPresignedUrl(mediaType as any, previewFile.type, previewFile.size);
                const params = data.data;
                if (params.timestamp && params.signature && params.apiKey && params.folder) {
                    publicUrl = await mediaApi.uploadToCloudinary(previewFile, params.uploadUrl, {
                        timestamp: params.timestamp,
                        signature: params.signature,
                        apiKey: params.apiKey,
                        folder: params.folder,
                    });
                } else {
                    throw new Error("Upload failed");
                }
            }

            const socket = getSocket();
            const payload = {
                conversationId: activeConversationId,
                messageType: messageType as any,
                body: caption || previewFile.name,
                mediaUrl: publicUrl,
                mediaMimeType: previewFile.type,
            };

            if (socket?.connected) {
                socket.emit("send_message", payload, (response: any) => {
                    if (response.success) {
                        toast.success("File sent!", { id: toastId });
                    } else {
                        toast.error("Failed to send", { id: toastId });
                    }
                });
            } else {
                await messagesApi.sendMessage(payload);
                toast.success("File sent!", { id: toastId });
            }

            setPreviewFile(null);
        } catch (err: any) {
            console.error("Upload failed:", err);
            toast.error(err?.message || "Failed to upload file", { id: toastId });
        } finally {
            setIsSendingMedia(false);
        }
    };

    const handleLoadMore = () => {
        if (!activeConversationId || !messages.length) return;
        const firstMsg = messages[0];
        fetchMessages(activeConversationId, firstMsg._id);
    };

    const getOtherParticipant = () => {
        if (!activeConversation || activeConversation.isGroupChat) return null;
        return activeConversation.participants.find((p) => p._id !== user?._id);
    };

    const getConvName = () => {
        if (!activeConversation) return "";
        if (activeConversation.isGroupChat)
            return activeConversation.groupName || "Group Chat";
        const other = getOtherParticipant();
        return other?.displayName || other?.username || "Unknown";
    };

    const getConvStatus = () => {
        if (!activeConversation) return "";
        if (activeConversation.isGroupChat) {
            return `${activeConversation.participants.length} members`;
        }
        const other = getOtherParticipant();
        if (!other) return "";
        if (other.status === "online") return "Online";
        return `Last seen ${other.lastSeen ? new Date(other.lastSeen).toLocaleString() : "recently"}`;
    };

    const openUserProfile = (userId: string) => {
        setProfileUserId(userId);
        setShowProfile(true);
        setShowSettings(false);
    };

    const openOtherUserProfile = () => {
        const other = getOtherParticipant();
        if (other) openUserProfile(other._id);
    };

    // No conversation selected
    if (!activeConversation) {
        return (
            <div className="flex-1 flex items-center justify-center bg-wa-panel-bg">
                <div className="text-center">
                    <svg
                        className="w-24 h-24 mx-auto mb-4 text-wa-text-light/30"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1}
                            d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                        />
                    </svg>
                    <h2 className="text-xl font-medium text-wa-text-secondary">
                        Select a conversation
                    </h2>
                    <p className="text-sm text-wa-text-light mt-1">
                        Choose a chat from the sidebar to start messaging
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="flex-1 flex flex-col bg-wa-panel-bg min-w-0">
            {/* Chat Header */}
            <div className="px-4 py-3 bg-white border-b border-wa-border/50 flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                    <button
                        onClick={activeConversation.isGroupChat ? undefined : openOtherUserProfile}
                        className={clsx(
                            "w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0 overflow-hidden",
                            activeConversation.isGroupChat ? "bg-blue-500" : "bg-wa-teal cursor-pointer hover:opacity-80 transition-opacity"
                        )}
                        disabled={activeConversation.isGroupChat}
                    >
                        {activeConversation.isGroupChat ? (
                            activeConversation.groupAvatarUrl ? (
                                <img src={activeConversation.groupAvatarUrl} alt="" className="w-full h-full object-cover" />
                            ) : (
                                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                                    <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
                                </svg>
                            )
                        ) : getOtherParticipant()?.profilePictureUrl ? (
                            <img
                                src={getOtherParticipant()!.profilePictureUrl!}
                                alt=""
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            getConvName().charAt(0).toUpperCase()
                        )}
                    </button>
                    <div
                        className={clsx(
                            "min-w-0",
                            !activeConversation.isGroupChat && "cursor-pointer hover:opacity-80 transition-opacity"
                        )}
                        onClick={activeConversation.isGroupChat ? undefined : openOtherUserProfile}
                    >
                        <h2 className="font-semibold text-wa-text-primary truncate">
                            {getConvName()}
                        </h2>
                        <p className="text-xs text-wa-text-secondary">
                            {isSomeoneTyping ? (
                                <span className="text-wa-teal">
                                    {typingInConv.length === 1
                                        ? "typing..."
                                        : `${typingInConv.length} typing...`}
                                </span>
                            ) : (
                                getConvStatus()
                            )}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-1">
                    <button
                        onClick={() => {
                            setShowSearch(!showSearch);
                            setShowGallery(false);
                        }}
                        title="Search Messages"
                        className={clsx(
                            "p-2 rounded-lg transition-colors",
                            showSearch
                                ? "bg-wa-teal/10 text-wa-teal"
                                : "hover:bg-wa-panel-bg text-wa-text-secondary"
                        )}
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                    </button>
                    <button
                        onClick={() => {
                            setShowGallery(!showGallery);
                            setShowSearch(false);
                        }}
                        title="Media Gallery"
                        className={clsx(
                            "p-2 rounded-lg transition-colors",
                            showGallery
                                ? "bg-wa-teal/10 text-wa-teal"
                                : "hover:bg-wa-panel-bg text-wa-text-secondary"
                        )}
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                    </button>
                    {activeConversation.isGroupChat && (
                        <button
                            onClick={() => setShowSettings(!showSettings)}
                            title="Group Settings"
                            className={clsx(
                                "p-2 rounded-lg transition-colors",
                                showSettings
                                    ? "bg-wa-teal/10 text-wa-teal"
                                    : "hover:bg-wa-panel-bg text-wa-text-secondary"
                            )}
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                            </svg>
                        </button>
                    )}
                </div>
            </div>

            {/* Side panels */}
            {showSearch && activeConversationId && (
                <SearchPanel
                    conversationId={activeConversationId}
                    onClose={() => setShowSearch(false)}
                />
            )}
            {showGallery && activeConversationId && (
                <MediaGallery
                    conversationId={activeConversationId}
                    onClose={() => setShowGallery(false)}
                />
            )}
            {showProfile && profileUserId && (
                <UserProfile
                    userId={profileUserId}
                    onClose={() => {
                        setShowProfile(false);
                        setProfileUserId(null);
                    }}
                />
            )}

            {/* Messages */}
            <div
                ref={messagesContainerRef}
                className="flex-1 overflow-y-auto px-[5%] py-3 space-y-[2px] chat-wallpaper"
            >
                {hasMore && (
                    <button
                        onClick={handleLoadMore}
                        disabled={isConvLoading}
                        className="w-full py-2 text-xs text-wa-teal hover:underline"
                    >
                        {isConvLoading ? "Loading..." : "Load older messages"}
                    </button>
                )}

                {messages.map((msg, idx) => {
                    const senderId =
                        typeof msg.senderId === "string"
                            ? msg.senderId
                            : msg.senderId._id;
                    const isOwn = senderId === user?._id;

                    // Show sender info if first message or different sender
                    const prevMsg = messages[idx - 1];
                    const prevSenderId = prevMsg
                        ? typeof prevMsg.senderId === "string"
                            ? prevMsg.senderId
                            : prevMsg.senderId._id
                        : null;
                    const showSender = !isOwn && senderId !== prevSenderId;

                    return (
                        <MessageBubble
                            key={msg._id}
                            message={msg}
                            isOwn={isOwn}
                            showSender={showSender}
                            onReply={() => {
                                setReplyToData(msg);
                                setReplyingTo(msg);
                            }}
                            onThread={() => setThreadParent(msg)}
                            onViewProfile={openUserProfile}
                        />
                    );
                })}

                {/* Typing indicator */}
                {isSomeoneTyping && (
                    <div className="flex items-center gap-2 text-xs text-wa-text-secondary animate-fade-in">
                        <div className="flex gap-1">
                            <span className="w-2 h-2 bg-wa-text-light rounded-full animate-bounce-dot" style={{ animationDelay: "0s" }} />
                            <span className="w-2 h-2 bg-wa-text-light rounded-full animate-bounce-dot" style={{ animationDelay: "0.2s" }} />
                            <span className="w-2 h-2 bg-wa-text-light rounded-full animate-bounce-dot" style={{ animationDelay: "0.4s" }} />
                        </div>
                        <span>Someone is typing...</span>
                    </div>
                )}

                <div ref={messagesEndRef} />
            </div>

            {/* Smart Replies */}
            {smartReplies.length > 0 && (
                <SmartReplyBar
                    replies={smartReplies}
                    onSelect={(reply) => setMessageText(reply)}
                />
            )}

            {/* Reply Preview */}
            {replyToData && (
                <div className="px-4 py-2 bg-white border-t border-wa-border/50 flex items-center gap-2 animate-slide-in">
                    <div className="flex-1 min-w-0">
                        <p className="text-xs text-wa-teal font-medium">
                            Replying to{" "}
                            {typeof replyToData.senderId === "string"
                                ? "User"
                                : replyToData.senderId.displayName}
                        </p>
                        <p className="text-xs text-wa-text-secondary truncate">
                            {replyToData.body || "[Media]"}
                        </p>
                    </div>
                    <button
                        onClick={() => {
                            setReplyToData(null);
                            setReplyingTo(null);
                        }}
                        className="p-1 text-wa-text-light hover:text-wa-text-primary"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
            )}

            {/* Message Input */}
            <form
                onSubmit={handleSendMessage}
                className="px-4 py-3 bg-white border-t border-wa-border/50 flex items-end gap-2"
            >
                {/* File upload */}
                <label className="p-2 rounded-lg hover:bg-wa-panel-bg cursor-pointer text-wa-text-secondary hover:text-wa-teal transition-colors flex-shrink-0">
                    <input
                        type="file"
                        className="hidden"
                        onChange={handleFileSelect}
                        accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip,.rar"
                    />
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                    </svg>
                </label>

                {/* Emoji picker */}
                <div className="relative flex-shrink-0">
                    <button
                        type="button"
                        onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                        className="p-2 rounded-lg hover:bg-wa-panel-bg text-wa-text-secondary hover:text-wa-teal transition-colors"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                    </button>
                    {showEmojiPicker && (
                        <EmojiPicker
                            onSelect={(emoji) =>
                                setMessageText((prev) => prev + emoji)
                            }
                            onClose={() => setShowEmojiPicker(false)}
                        />
                    )}
                </div>

                {/* Text input */}
                <div className="flex-1 min-w-0">
                    <textarea
                        value={messageText}
                        onChange={(e) => {
                            setMessageText(e.target.value);
                            handleTyping();
                        }}
                        onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault();
                                handleSendMessage(e);
                            }
                        }}
                        placeholder="Type a message..."
                        rows={1}
                        className="w-full px-4 py-2.5 rounded-xl bg-wa-panel-bg text-sm outline-none focus:ring-2 focus:ring-wa-teal-light/20 resize-none max-h-32"
                    />
                </div>

                {/* Send button */}
                <button
                    type="submit"
                    disabled={!messageText.trim() || isSending}
                    className={clsx(
                        "p-2.5 rounded-xl transition-all flex-shrink-0",
                        messageText.trim()
                            ? "bg-wa-teal text-white hover:bg-wa-teal-dark"
                            : "bg-wa-panel-bg text-wa-text-light"
                    )}
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                    </svg>
                </button>
            </form>

            {/* Thread Panel */}
            {threadParent && activeConversationId && (
                <ThreadPanel
                    parentMessage={threadParent}
                    conversationId={activeConversationId}
                    onClose={() => setThreadParent(null)}
                />
            )}

            {/* Conversation Settings Panel */}
            {showSettings && activeConversation && (
                <ConversationSettings
                    conversation={activeConversation}
                    onClose={() => setShowSettings(false)}
                />
            )}
        </div>
    );
}
