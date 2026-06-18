import { useState, useEffect } from "react";
import { useChatStore } from "../stores/chatStore";
import { useAuthStore } from "../stores/authStore";
import Sidebar from "../components/Sidebar";
import ChatWindow from "../components/ChatWindow";
import NewChatModal from "../components/NewChatModal";

export default function ChatPage() {
    const { fetchConversations } = useChatStore();
    const { loadUser, isLoading } = useAuthStore();
    const [showNewChat, setShowNewChat] = useState(false);
    const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

    useEffect(() => {
        loadUser().then(() => {
            fetchConversations();
        });
    }, []);

    if (isLoading) {
        return (
            <div className="h-screen flex items-center justify-center bg-wa-panel-bg">
                <div className="text-center">
                    <div className="w-16 h-16 bg-wa-teal rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg animate-pulse">
                        <svg
                            viewBox="0 0 24 24"
                            className="w-8 h-8 text-white"
                            fill="currentColor"
                        >
                            <path d="M8.691 2.188C3.891 2.188 0 5.476 0 9.53c0 2.212 1.17 4.203 3.002 5.55a.59.59 0 0 1 .213.665l-.39 1.48c-.019.07-.048.141-.048.213 0 .163.13.295.29.295a.326.326 0 0 0 .167-.054l1.903-1.114a.864.864 0 0 1 .717-.098 10.16 10.16 0 0 0 2.837.403c.276 0 .543-.027.811-.05-.857-2.578.157-4.972 1.932-6.446 1.703-1.415 3.882-1.98 5.853-1.838-.576-3.583-4.196-6.348-8.596-6.348zM5.785 5.991c.642 0 1.162.529 1.162 1.18a1.17 1.17 0 0 1-1.162 1.178A1.17 1.17 0 0 1 4.623 7.17c0-.651.52-1.18 1.162-1.18zm5.813 0c.642 0 1.162.529 1.162 1.18a1.17 1.17 0 0 1-1.162 1.178 1.17 1.17 0 0 1-1.162-1.178c0-.651.52-1.18 1.162-1.18z" />
                        </svg>
                    </div>
                    <p className="text-wa-text-secondary text-sm">Loading WeChat...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="h-screen flex bg-white overflow-hidden relative">
            {/* Mobile hamburger */}
            <button
                onClick={() => setMobileSidebarOpen(true)}
                className="md:hidden fixed top-3 left-3 z-30 p-2 bg-white rounded-lg shadow-md border border-wa-border/50 text-wa-text-secondary"
            >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
            </button>

            <Sidebar
                onNewChat={() => setShowNewChat(true)}
                isMobileOpen={mobileSidebarOpen}
                onMobileClose={() => setMobileSidebarOpen(false)}
            />
            <ChatWindow />
            <NewChatModal
                isOpen={showNewChat}
                onClose={() => setShowNewChat(false)}
            />
        </div>
    );
}
