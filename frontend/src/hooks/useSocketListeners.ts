import { useEffect } from "react";
import { getSocket } from "../socket";
import { useMessageStore } from "../store/messageStore";
import { useConversationStore } from "../store/conversationStore";
import type { Message, Conversation, MessageReaction } from "../types";

/**
 * Hook to subscribe to all socket events and route them
 * to the appropriate Zustand stores.
 */
export function useSocketListeners() {
    const {
        addMessage, updateMessageStatus, setTypingUser,
        updateReactions, addThreadReply, incrementUnread,
    } = useMessageStore();
    const { updateLastMessage, addOrUpdateConversation } =
        useConversationStore();

    useEffect(() => {
        let cleanup: (() => void) | undefined;

        (async () => {
            try {
                const socket = await getSocket();

                /* ── Incoming Messages ──────────────── */
                const onReceiveMessage = (message: Message) => {
                    addMessage(message);
                    updateLastMessage(message.conversationId, {
                        text:
                            message.body?.slice(0, 100) ??
                            (message.mediaUrl ? "[Media]" : ""),
                        senderId:
                            typeof message.senderId === "string"
                                ? message.senderId
                                : message.senderId?._id,
                        timestamp: message.createdAt,
                    });
                    // Increment unread (the ChatRoomScreen clears it when opened)
                    incrementUnread(message.conversationId);
                };

                /* ── Status Updates ─────────────────── */
                const onMessageStatusUpdate = (data: {
                    messageId: string;
                    status: Message["status"];
                    conversationId: string;
                }) => {
                    updateMessageStatus(
                        data.conversationId,
                        data.messageId,
                        data.status
                    );
                };

                /* ── Typing Indicators ──────────────── */
                const onUserTyping = (data: {
                    userId: string;
                    conversationId: string;
                    isTyping: boolean;
                }) => {
                    setTypingUser(
                        data.conversationId,
                        data.userId,
                        data.isTyping
                    );
                };

                /* ── New Conversations ──────────────── */
                const onNewConversation = (conversation: Conversation) => {
                    addOrUpdateConversation(conversation);
                };

                /* ── Reaction Updates ───────────────── */
                const onReactionUpdate = (data: {
                    messageId: string;
                    conversationId: string;
                    reactions: MessageReaction[];
                }) => {
                    updateReactions(
                        data.conversationId,
                        data.messageId,
                        data.reactions
                    );
                };

                /* ── Thread Replies ─────────────────── */
                const onThreadReply = (data: {
                    parentMessageId: string;
                    message: Message;
                }) => {
                    addThreadReply(data.parentMessageId, data.message);
                    // Also add to main message list if it's in the same conversation
                    addMessage(data.message);
                };

                /* ── Register Listeners ─────────────── */
                socket.on("receive_message", onReceiveMessage);
                socket.on("message_status_update", onMessageStatusUpdate);
                socket.on("user_typing", onUserTyping);
                socket.on("new_conversation", onNewConversation);
                socket.on("reaction_update", onReactionUpdate);
                socket.on("thread_reply", onThreadReply);

                cleanup = () => {
                    socket.off("receive_message", onReceiveMessage);
                    socket.off("message_status_update", onMessageStatusUpdate);
                    socket.off("user_typing", onUserTyping);
                    socket.off("new_conversation", onNewConversation);
                    socket.off("reaction_update", onReactionUpdate);
                    socket.off("thread_reply", onThreadReply);
                };
            } catch (err) {
                console.error("[HOOK] Socket listener setup failed:", err);
            }
        })();

        return () => {
            cleanup?.();
        };
    }, []);
}
