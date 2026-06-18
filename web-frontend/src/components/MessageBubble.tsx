import { Message, messagesApi } from "../api/messages";
import { useAuthStore } from "../stores/authStore";
import { getSocket } from "../services/socket";
import { format } from "date-fns";
import toast from "react-hot-toast";
import clsx from "clsx";
import { useState } from "react";
import MediaViewer from "./MediaViewer";

interface Props {
    message: Message;
    isOwn: boolean;
    showSender: boolean;
    onReply: () => void;
    onThread: () => void;
    onDelete?: () => void;
    onViewProfile?: (userId: string) => void;
}

export default function MessageBubble({
    message,
    isOwn,
    showSender,
    onReply,
    onThread,
    onDelete,
    onViewProfile,
}: Props) {
    const { user } = useAuthStore();
    const [viewerMedia, setViewerMedia] = useState<{ url: string; type: "image" | "video" } | null>(null);

    const senderName =
        typeof message.senderId === "string"
            ? "User"
            : message.senderId.displayName;

    const senderAvatar =
        typeof message.senderId === "string"
            ? "U"
            : message.senderId.displayName?.charAt(0).toUpperCase();

    const senderProfilePic =
        typeof message.senderId === "string"
            ? null
            : message.senderId.profilePictureUrl;

    const handleReaction = (emoji: string) => {
        const socket = getSocket();
        if (!socket) return;
        const convId =
            typeof message.conversationId === "string"
                ? message.conversationId
                : (message.conversationId as any)._id;

        const existingReaction = message.reactions?.find(
            (r) => r.userId === user?._id && r.emoji === emoji
        );

        if (existingReaction) {
            socket.emit("remove_reaction", {
                messageId: message._id,
                emoji,
                conversationId: convId,
            });
        } else {
            socket.emit("add_reaction", {
                messageId: message._id,
                emoji,
                conversationId: convId,
            });
        }
    };

    const handleDelete = async () => {
        if (!confirm("Delete this message?")) return;
        try {
            await messagesApi.deleteMessage(message._id);
            toast.success("Message deleted");
            onDelete?.();
        } catch {
            toast.error("Failed to delete message");
        }
    };

    const statusIcon = () => {
        if (!isOwn) return null;
        switch (message.status) {
            case "read":
                return (
                    <svg className="w-4 h-4 text-wa-teal" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                );
            case "delivered":
                return (
                    <svg className="w-4 h-4 text-wa-text-light" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                );
            default:
                return (
                    <svg className="w-4 h-4 text-wa-text-light" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                );
        }
    };

    const renderMedia = () => {
        if (!message.mediaUrl) return null;
        switch (message.messageType) {
            case "image":
                return (
                    <img
                        src={message.mediaUrl}
                        alt="Shared image"
                        className="max-w-[280px] rounded-lg mb-1 cursor-pointer hover:opacity-90 transition-opacity"
                        onClick={() => setViewerMedia({ url: message.mediaUrl!, type: "image" })}
                    />
                );
            case "video":
                return (
                    <div className="relative group/video">
                        <video
                            src={message.mediaUrl}
                            controls
                            className="max-w-[280px] rounded-lg mb-1"
                        />
                        <button
                            onClick={() => setViewerMedia({ url: message.mediaUrl!, type: "video" })}
                            className="absolute top-2 right-2 p-1.5 rounded-full bg-black/50 text-white opacity-0 group-hover/video:opacity-100 transition-opacity"
                            title="Open full screen"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                            </svg>
                        </button>
                    </div>
                );
            case "audio":
                return (
                    <div className="flex items-center gap-2 mb-1">
                        <audio src={message.mediaUrl} controls className="max-w-[240px]" />
                        <a
                            href={message.mediaUrl}
                            download
                            className="p-1.5 rounded-full hover:bg-black/5 text-wa-text-secondary transition-colors flex-shrink-0"
                            title="Download audio"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                            </svg>
                        </a>
                    </div>
                );
            case "file":
                return (
                    <div className="flex items-center gap-2 mb-1">
                        <a
                            href={message.mediaUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 px-3 py-2 bg-white/50 rounded-lg hover:bg-white/80 transition-colors flex-1 min-w-0"
                        >
                            <svg className="w-5 h-5 text-wa-teal flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            <span className="text-xs truncate">{message.body || "File"}</span>
                        </a>
                        <a
                            href={message.mediaUrl}
                            download
                            className="p-2 rounded-lg hover:bg-black/5 text-wa-text-secondary transition-colors flex-shrink-0"
                            title="Download file"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                            </svg>
                        </a>
                    </div>
                );
            default:
                return null;
        }
    };

    const quickReactions = ["👍", "❤️", "😂", "😮", "😢", "🙏"];

    const senderIdStr =
        typeof message.senderId === "string"
            ? message.senderId
            : message.senderId._id;

    const handleViewProfile = () => {
        if (onViewProfile && senderIdStr) {
            onViewProfile(senderIdStr);
        }
    };

    return (
        <div
            className={clsx(
                "group flex gap-2 animate-fade-in",
                isOwn ? "flex-row-reverse" : "flex-row"
            )}
        >
            {/* Avatar */}
            {!isOwn && showSender ? (
                <button
                    onClick={handleViewProfile}
                    className="w-8 h-8 rounded-full bg-wa-teal flex items-center justify-center text-white text-xs font-semibold flex-shrink-0 mt-auto cursor-pointer hover:opacity-80 transition-opacity overflow-hidden"
                >
                    {senderProfilePic ? (
                        <img src={senderProfilePic} alt="" className="w-full h-full object-cover" />
                    ) : (
                        senderAvatar
                    )}
                </button>
            ) : !isOwn ? (
                <div className="w-8 flex-shrink-0" />
            ) : null}

            {/* Bubble */}
            <div className={clsx("max-w-[65%] min-w-0", isOwn && "flex flex-col items-end")}>
                {/* Sender name */}
                {showSender && !isOwn && (
                    <button
                        onClick={handleViewProfile}
                        className="text-xs text-wa-text-secondary mb-1 ml-1 hover:text-wa-teal hover:underline cursor-pointer"
                    >
                        {senderName}
                    </button>
                )}

                {/* Reply preview */}
                {message.replyTo && (
                    <div
                        className={clsx(
                            "px-3 py-1.5 rounded-t-xl text-xs border-l-2 mb-0",
                            isOwn
                                ? "bg-wa-teal/20 border-wa-teal text-wa-text-secondary"
                                : "bg-gray-100 border-gray-300 text-wa-text-secondary"
                        )}
                    >
                        <p className="font-medium text-[10px]">{message.replyTo.senderName}</p>
                        <p className="truncate">{message.replyTo.body || "[Media]"}</p>
                    </div>
                )}

                <div
                    className={clsx(
                        "relative px-[9px] pt-[6px] pb-[8px] rounded-lg",
                        isOwn
                            ? "bg-wa-bubble-out text-wa-text-primary bubble-tail-out"
                            : "bg-wa-bubble-in text-wa-text-primary bubble-tail-in shadow-wa",
                        message.replyTo && "rounded-t-none"
                    )}
                >
                    {/* Encrypted indicator */}
                    {message.isEncrypted && (
                        <span className="text-[10px] opacity-60 mr-1">🔒</span>
                    )}

                    {/* Media */}
                    {renderMedia()}

                    {/* Text */}
                    {message.body && message.messageType === "text" && (
                        <p className="text-sm whitespace-pre-wrap break-words">
                            {message.body}
                        </p>
                    )}

                    {/* Status & Time — WhatsApp style inline */}
                    <span className="float-right ml-2 mt-1 flex items-center gap-[3px] translate-y-[2px]">
                        <span className="text-[11px] text-wa-text-time leading-none">
                            {format(new Date(message.createdAt), "HH:mm")}
                        </span>
                        {statusIcon()}
                    </span>

                    {/* Hover actions */}
                    <div
                        className={clsx(
                            "absolute top-0 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5 z-10",
                            isOwn ? "-left-20" : "-right-20"
                        )}
                    >
                        {/* Quick reactions */}
                        {quickReactions.slice(0, 3).map((emoji) => (
                            <button
                                key={emoji}
                                onClick={() => handleReaction(emoji)}
                                className="w-6 h-6 text-xs hover:scale-125 transition-transform bg-white rounded-full shadow-sm flex items-center justify-center"
                            >
                                {emoji}
                            </button>
                        ))}
                        <button
                            onClick={onReply}
                            className="w-6 h-6 text-xs hover:scale-125 transition-transform bg-white rounded-full shadow-sm flex items-center justify-center text-wa-text-secondary"
                            title="Reply"
                        >
                            ↩
                        </button>
                        <button
                            onClick={onThread}
                            className="w-6 h-6 text-xs hover:scale-125 transition-transform bg-white rounded-full shadow-sm flex items-center justify-center text-wa-text-secondary"
                            title="Thread"
                        >
                            🧵
                        </button>
                        {isOwn && (
                            <button
                                onClick={handleDelete}
                                className="w-6 h-6 text-xs hover:scale-125 transition-transform bg-white rounded-full shadow-sm flex items-center justify-center text-red-400 hover:text-red-600"
                                title="Delete"
                            >
                                🗑
                            </button>
                        )}
                    </div>
                </div>

                {/* Reactions */}
                {message.reactions && message.reactions.length > 0 && (
                    <div className={clsx("flex flex-wrap gap-1 mt-1", isOwn && "justify-end")}>
                        {Object.entries(
                            message.reactions.reduce(
                                (acc: Record<string, { emoji: string; count: number; reacted: boolean }>, r) => {
                                    if (!acc[r.emoji]) acc[r.emoji] = { emoji: r.emoji, count: 0, reacted: false };
                                    acc[r.emoji].count++;
                                    if (r.userId === user?._id) acc[r.emoji].reacted = true;
                                    return acc;
                                },
                                {}
                            )
                        ).map(([, group]) => (
                            <button
                                key={group.emoji}
                                onClick={() => handleReaction(group.emoji)}
                                className={clsx(
                                    "px-1.5 py-0.5 rounded-full text-xs flex items-center gap-0.5 border transition-colors",
                                    group.reacted
                                        ? "bg-wa-teal/10 border-wa-teal/30"
                                        : "bg-white border-wa-border/30"
                                )}
                            >
                                <span>{group.emoji}</span>
                                {group.count > 1 && <span className="text-[10px]">{group.count}</span>}
                            </button>
                        ))}
                    </div>
                )}

                {/* Thread count */}
                {message.threadCount > 0 && (
                    <button
                        onClick={onThread}
                        className={clsx(
                            "text-xs text-wa-teal hover:underline mt-1 flex items-center gap-1",
                            isOwn && "self-end"
                        )}
                    >
                        🧵 {message.threadCount} {message.threadCount === 1 ? "reply" : "replies"}
                    </button>
                )}
            </div>

            {/* Full-screen media viewer with download */}
            {viewerMedia && (
                <MediaViewer
                    url={viewerMedia.url}
                    type={viewerMedia.type}
                    fileName={message.body || undefined}
                    onClose={() => setViewerMedia(null)}
                />
            )}
        </div>
    );
}
