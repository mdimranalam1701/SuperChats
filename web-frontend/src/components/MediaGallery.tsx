import { useState, useEffect } from "react";
import { searchApi } from "../api/search";
import { Message } from "../api/messages";
import { format } from "date-fns";
import MediaViewer from "./MediaViewer";
import clsx from "clsx";

interface Props {
    conversationId: string;
    onClose: () => void;
}

type FilterType = "image" | "video" | "audio" | "file" | undefined;

export default function MediaGallery({ conversationId, onClose }: Props) {
    const [media, setMedia] = useState<Message[]>([]);
    const [filter, setFilter] = useState<FilterType>();
    const [isLoading, setIsLoading] = useState(true);
    const [viewerItem, setViewerItem] = useState<{ url: string; type: "image" | "video"; name?: string } | null>(null);

    useEffect(() => {
        loadMedia();
    }, [conversationId, filter]);

    const loadMedia = async () => {
        setIsLoading(true);
        try {
            const { data } = await searchApi.getMediaGallery(conversationId, filter);
            setMedia(data.data.media);
        } catch {
            setMedia([]);
        } finally {
            setIsLoading(false);
        }
    };

    const filters: { label: string; value: FilterType; icon: JSX.Element }[] = [
        {
            label: "All",
            value: undefined,
            icon: (
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
            ),
        },
        {
            label: "Photos",
            value: "image",
            icon: (
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
            ),
        },
        {
            label: "Videos",
            value: "video",
            icon: (
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
            ),
        },
        {
            label: "Audio",
            value: "audio",
            icon: (
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2z" />
                </svg>
            ),
        },
        {
            label: "Docs",
            value: "file",
            icon: (
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
            ),
        },
    ];

    const getFileExtension = (msg: Message) => {
        if (msg.mediaMimeType) return msg.mediaMimeType.split("/")[1]?.toUpperCase();
        if (msg.body) return msg.body.split(".").pop()?.toUpperCase();
        return "FILE";
    };

    const getFileName = (msg: Message) => {
        return msg.body || `${msg.messageType}.${getFileExtension(msg)?.toLowerCase() || "bin"}`;
    };

    const handleItemClick = (msg: Message) => {
        if (!msg.mediaUrl) return;
        if (msg.messageType === "image") {
            setViewerItem({ url: msg.mediaUrl, type: "image", name: getFileName(msg) });
        } else if (msg.messageType === "video") {
            setViewerItem({ url: msg.mediaUrl, type: "video", name: getFileName(msg) });
        } else {
            window.open(msg.mediaUrl, "_blank");
        }
    };

    return (
        <div className="bg-white border-b border-wa-border/50 max-h-[380px] flex flex-col animate-slide-in">
            {/* Header */}
            <div className="px-4 py-3 flex items-center justify-between border-b border-wa-border/30 bg-gradient-to-r from-wa-teal/5 to-transparent">
                <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-wa-teal/10 flex items-center justify-center">
                        <svg className="w-4 h-4 text-wa-teal" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                    </div>
                    <div>
                        <h3 className="text-sm font-semibold text-wa-text-primary">Shared Media</h3>
                        {!isLoading && (
                            <p className="text-[11px] text-wa-text-secondary">
                                {media.length} {media.length === 1 ? "item" : "items"}
                            </p>
                        )}
                    </div>
                </div>
                <button
                    onClick={onClose}
                    className="p-1.5 rounded-lg hover:bg-wa-panel-bg text-wa-text-secondary transition-colors"
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>

            {/* Filter tabs */}
            <div className="px-3 py-2 flex gap-1.5 border-b border-wa-border/30 overflow-x-auto">
                {filters.map((f) => (
                    <button
                        key={f.label}
                        onClick={() => setFilter(f.value)}
                        className={clsx(
                            "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap",
                            filter === f.value
                                ? "bg-wa-teal text-white shadow-sm"
                                : "bg-wa-panel-bg text-wa-text-secondary hover:bg-gray-200"
                        )}
                    >
                        {f.icon}
                        {f.label}
                    </button>
                ))}
            </div>

            {/* Media grid */}
            <div className="flex-1 overflow-y-auto p-3">
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center h-32 gap-2">
                        <div className="animate-spin w-6 h-6 border-2 border-wa-teal border-t-transparent rounded-full" />
                        <p className="text-xs text-wa-text-secondary">Loading media...</p>
                    </div>
                ) : media.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-32 gap-2">
                        <div className="w-12 h-12 rounded-full bg-wa-panel-bg flex items-center justify-center">
                            <svg className="w-6 h-6 text-wa-text-light" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                        </div>
                        <p className="text-sm text-wa-text-secondary font-medium">No media found</p>
                        <p className="text-xs text-wa-text-light">
                            {filter ? `No ${filter}s shared yet` : "Nothing shared in this chat yet"}
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-3 gap-2">
                        {media.map((msg) => (
                            <div
                                key={msg._id}
                                className="group relative aspect-square rounded-xl overflow-hidden bg-wa-panel-bg cursor-pointer hover:shadow-md transition-all duration-200"
                                onClick={() => handleItemClick(msg)}
                            >
                                {msg.messageType === "image" && msg.mediaUrl ? (
                                    <>
                                        <img
                                            src={msg.mediaUrl}
                                            alt=""
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                                    </>
                                ) : msg.messageType === "video" && msg.mediaUrl ? (
                                    <>
                                        <video
                                            src={msg.mediaUrl}
                                            className="w-full h-full object-cover"
                                        />
                                        {/* Play button overlay */}
                                        <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/30 transition-colors">
                                            <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                                                <svg className="w-5 h-5 text-wa-teal ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                                                    <path d="M8 5v14l11-7z" />
                                                </svg>
                                            </div>
                                        </div>
                                    </>
                                ) : (
                                    <div className="w-full h-full flex flex-col items-center justify-center p-3 bg-gradient-to-br from-wa-panel-bg to-gray-100">
                                        <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center mb-2">
                                            <svg className="w-5 h-5 text-wa-teal" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                            </svg>
                                        </div>
                                        <span className="text-[10px] font-medium text-wa-text-secondary truncate w-full text-center">
                                            {getFileName(msg)}
                                        </span>
                                        <span className="text-[9px] text-wa-text-light mt-0.5">
                                            .{getFileExtension(msg)}
                                        </span>
                                    </div>
                                )}

                                {/* Date overlay */}
                                <div className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/50 text-[9px] text-white opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm">
                                    {format(new Date(msg.createdAt), "MMM d")}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Full-screen viewer */}
            {viewerItem && (
                <MediaViewer
                    url={viewerItem.url}
                    type={viewerItem.type}
                    fileName={viewerItem.name}
                    onClose={() => setViewerItem(null)}
                />
            )}
        </div>
    );
}
