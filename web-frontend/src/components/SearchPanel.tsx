import { useState, useEffect } from "react";
import { searchApi } from "../api/search";
import { Message } from "../api/messages";
import { useAuthStore } from "../stores/authStore";
import { format } from "date-fns";

interface Props {
    conversationId: string;
    onClose: () => void;
}

export default function SearchPanel({ conversationId, onClose }: Props) {
    const { user } = useAuthStore();
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<Message[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [hasSearched, setHasSearched] = useState(false);

    useEffect(() => {
        if (!query.trim()) {
            setResults([]);
            setHasSearched(false);
            return;
        }
        const timer = setTimeout(async () => {
            setIsLoading(true);
            setHasSearched(true);
            try {
                const { data } = await searchApi.searchMessages(query, conversationId);
                setResults(data.data);
            } catch {
                setResults([]);
            } finally {
                setIsLoading(false);
            }
        }, 500);
        return () => clearTimeout(timer);
    }, [query, conversationId]);

    const getSenderName = (msg: Message) => {
        if (typeof msg.senderId === "string") return "User";
        return msg.senderId.displayName;
    };

    const highlightMatch = (text: string, q: string) => {
        if (!q.trim()) return text;
        const regex = new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
        return text.replace(regex, '<mark class="bg-yellow-200 rounded px-0.5">$1</mark>');
    };

    return (
        <div className="bg-white border-b border-wa-border/50 max-h-[300px] flex flex-col animate-slide-in">
            {/* Header */}
            <div className="px-4 py-2 flex items-center justify-between border-b border-wa-border/30">
                <h3 className="text-sm font-semibold text-wa-text-primary">Search Messages</h3>
                <button
                    onClick={onClose}
                    className="p-1 rounded hover:bg-wa-panel-bg text-wa-text-secondary"
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>

            {/* Search input */}
            <div className="px-4 py-2">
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
                        placeholder="Search in conversation..."
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        className="w-full pl-9 pr-4 py-2 rounded-lg bg-wa-panel-bg text-sm outline-none focus:ring-2 focus:ring-wa-teal-light/20"
                        autoFocus
                    />
                </div>
            </div>

            {/* Results */}
            <div className="flex-1 overflow-y-auto px-4 pb-3 space-y-2">
                {isLoading ? (
                    <div className="flex items-center justify-center h-20">
                        <div className="animate-spin w-5 h-5 border-2 border-wa-teal border-t-transparent rounded-full" />
                    </div>
                ) : hasSearched && results.length === 0 ? (
                    <p className="text-center text-sm text-wa-text-secondary py-8">
                        No messages found
                    </p>
                ) : (
                    results.map((msg) => {
                        const isOwn =
                            (typeof msg.senderId === "string"
                                ? msg.senderId
                                : msg.senderId._id) === user?._id;

                        return (
                            <div
                                key={msg._id}
                                className="px-3 py-2 rounded-lg hover:bg-wa-panel-bg/80 transition-colors cursor-pointer"
                            >
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="text-xs font-medium text-wa-text-primary">
                                        {getSenderName(msg)}
                                    </span>
                                    <span className="text-[10px] text-wa-text-light">
                                        {format(new Date(msg.createdAt), "MMM d, HH:mm")}
                                    </span>
                                </div>
                                <p
                                    className="text-sm text-wa-text-secondary"
                                    dangerouslySetInnerHTML={{
                                        __html: highlightMatch(msg.body || "[Media]", query),
                                    }}
                                />
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
}
