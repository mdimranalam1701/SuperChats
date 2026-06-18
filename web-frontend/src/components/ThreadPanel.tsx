import { useState, useEffect, useRef, FormEvent } from "react";
import { Message } from "../api/messages";
import { useAuthStore } from "../stores/authStore";
import { getSocket } from "../services/socket";
import { searchApi } from "../api/search";
import { format } from "date-fns";
import clsx from "clsx";

interface Props {
    parentMessage: Message;
    conversationId: string;
    onClose: () => void;
}

export default function ThreadPanel({ parentMessage, conversationId, onClose }: Props) {
    const { user } = useAuthStore();
    const [threadMessages, setThreadMessages] = useState<Message[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [replyText, setReplyText] = useState("");
    const [isSending, setIsSending] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        loadThread();
    }, [parentMessage._id]);

    const loadThread = async () => {
        setIsLoading(true);
        try {
            const { data } = await searchApi.getThreadMessages(parentMessage._id);
            setThreadMessages(data.data);
        } catch {
            setThreadMessages([]);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [threadMessages.length]);

    const handleSendReply = async (e: FormEvent) => {
        e.preventDefault();
        if (!replyText.trim() || isSending) return;
        setIsSending(true);

        const socket = getSocket();
        if (socket?.connected) {
            socket.emit(
                "send_thread_reply",
                {
                    parentMessageId: parentMessage._id,
                    conversationId,
                    messageType: "text",
                    body: replyText.trim(),
                },
                (response) => {
                    setIsSending(false);
                    if (response.success) {
                        setReplyText("");
                    }
                }
            );
        }
    };

    const getSenderName = (msg: Message) => {
        if (typeof msg.senderId === "string") return "User";
        return msg.senderId.displayName;
    };

    const getSenderAvatar = (msg: Message) => {
        if (typeof msg.senderId === "string") return "U";
        return msg.senderId.displayName?.charAt(0).toUpperCase();
    };

    return (
        <div className="fixed right-0 top-0 bottom-0 w-[380px] bg-white border-l border-wa-border shadow-xl z-40 flex flex-col animate-slide-in">
            {/* Header */}
            <div className="px-4 py-3 border-b border-wa-border/50 flex items-center justify-between">
                <h3 className="font-semibold text-wa-text-primary">Thread</h3>
                <button
                    onClick={onClose}
                    className="p-1 rounded-lg hover:bg-wa-panel-bg text-wa-text-secondary"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>

            {/* Parent message */}
            <div className="px-4 py-3 bg-wa-teal/5 border-b border-wa-border/30">
                <div className="flex items-start gap-2">
                    <div className="w-8 h-8 rounded-full bg-wa-teal flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                        {getSenderAvatar(parentMessage)}
                    </div>
                    <div className="min-w-0">
                        <p className="text-xs font-medium text-wa-text-primary">
                            {getSenderName(parentMessage)}
                        </p>
                        <p className="text-sm text-wa-text-secondary truncate mt-0.5">
                            {parentMessage.body || "[Media]"}
                        </p>
                        <p className="text-[10px] text-wa-text-light mt-1">
                            {parentMessage.threadCount || 0} replies
                        </p>
                    </div>
                </div>
            </div>

            {/* Thread messages */}
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
                {isLoading ? (
                    <div className="flex items-center justify-center h-20">
                        <div className="animate-spin w-5 h-5 border-2 border-wa-teal border-t-transparent rounded-full" />
                    </div>
                ) : threadMessages.length === 0 ? (
                    <p className="text-center text-sm text-wa-text-secondary py-8">
                        No replies yet. Start the thread!
                    </p>
                ) : (
                    threadMessages.map((msg) => {
                        const isOwn =
                            (typeof msg.senderId === "string"
                                ? msg.senderId
                                : msg.senderId._id) === user?._id;

                        return (
                            <div
                                key={msg._id}
                                className={clsx("flex gap-2", isOwn && "flex-row-reverse")}
                            >
                                {!isOwn && (
                                    <div className="w-7 h-7 rounded-full bg-wa-teal flex items-center justify-center text-white text-[10px] font-semibold flex-shrink-0">
                                        {getSenderAvatar(msg)}
                                    </div>
                                )}
                                <div
                                    className={clsx(
                                        "max-w-[75%] px-3 py-2 rounded-2xl text-sm",
                                        isOwn
                                            ? "bg-wa-bubble-out text-wa-text-primary rounded-br-md"
                                            : "bg-wa-bubble-out-other border border-wa-border/30 rounded-bl-md"
                                    )}
                                >
                                    {!isOwn && (
                                        <p className="text-[10px] font-medium text-wa-text-secondary mb-0.5">
                                            {getSenderName(msg)}
                                        </p>
                                    )}
                                    <p className="whitespace-pre-wrap break-words">{msg.body}</p>
                                    <p className="text-[10px] opacity-50 mt-1 text-right">
                                        {format(new Date(msg.createdAt), "HH:mm")}
                                    </p>
                                </div>
                            </div>
                        );
                    })
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Reply input */}
            <form
                onSubmit={handleSendReply}
                className="px-4 py-3 border-t border-wa-border/50 flex items-center gap-2"
            >
                <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Reply in thread..."
                    className="flex-1 px-4 py-2 rounded-xl bg-wa-panel-bg text-sm outline-none focus:ring-2 focus:ring-wa-teal-light/20"
                />
                <button
                    type="submit"
                    disabled={!replyText.trim() || isSending}
                    className={clsx(
                        "p-2 rounded-xl transition-colors",
                        replyText.trim()
                            ? "bg-wa-teal text-white"
                            : "bg-wa-panel-bg text-wa-text-light"
                    )}
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                    </svg>
                </button>
            </form>
        </div>
    );
}
