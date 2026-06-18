import { useEffect, useRef } from "react";
import { getSocket, connectSocket } from "../services/socket";
import { useAuthStore } from "../stores/authStore";
import { useChatStore } from "../stores/chatStore";
import { useMessagesStore } from "../stores/messagesStore";
import { Message } from "../api/messages";

export function useSocketSetup() {
    const { isAuthenticated, user } = useAuthStore();
    const {
        addMessageToConversation,
        setTypingUser,
    } = useChatStore();
    const {
        addMessage,
        addThreadReply,
        updateMessageStatus,
        updateReactions,
    } = useMessagesStore();
    const initialized = useRef(false);

    useEffect(() => {
        if (!isAuthenticated) return;

        const token = localStorage.getItem("accessToken");
        if (!token) return;

        const socket = getSocket() || connectSocket(token);

        // Avoid duplicate listeners
        if (initialized.current) return;
        initialized.current = true;

        socket.on("receive_message", (message: Message) => {
            addMessage(message);
            addMessageToConversation(message);
        });

        socket.on("user_typing", ({ userId, conversationId, isTyping }) => {
            if (userId !== user?._id) {
                setTypingUser(conversationId, userId, isTyping);
            }
        });

        socket.on("message_status_update", ({ messageId, status, conversationId }) => {
            updateMessageStatus(messageId, status, conversationId);
        });

        socket.on("reaction_update", ({ messageId, reactions, conversationId }) => {
            updateReactions(messageId, reactions, conversationId);
        });

        socket.on("thread_reply", ({ parentMessageId, message }) => {
            addThreadReply(parentMessageId, message);
        });

        socket.on("user_online", ({ userId, status }) => {
            // Update user status in conversation participants
            const { conversations, setActiveConversation } = useChatStore.getState();
            const { activeConversationId } = useChatStore.getState();
            const updated = conversations.map((c) => ({
                ...c,
                participants: c.participants.map((p) =>
                    p._id === userId ? { ...p, status: status as any } : p
                ),
            }));
            useChatStore.setState({ conversations: updated });
            if (activeConversationId) {
                const conv = updated.find((c) => c._id === activeConversationId);
                if (conv) useChatStore.setState({ activeConversation: conv });
            }
        });

        return () => {
            socket.off("receive_message");
            socket.off("user_typing");
            socket.off("message_status_update");
            socket.off("reaction_update");
            socket.off("thread_reply");
            socket.off("user_online");
            initialized.current = false;
        };
    }, [isAuthenticated, user?._id]);
}
