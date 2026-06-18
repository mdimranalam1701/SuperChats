import { useState, useRef } from "react";
import clsx from "clsx";

interface Props {
    file: File;
    onSend: (caption: string) => void;
    onCancel: () => void;
    isSending?: boolean;
}

export default function MediaPreview({ file, onSend, onCancel, isSending }: Props) {
    const [caption, setCaption] = useState("");
    const inputRef = useRef<HTMLInputElement>(null);

    const isImage = file.type.startsWith("image/");
    const isVideo = file.type.startsWith("video/");
    const isAudio = file.type.startsWith("audio/");
    const isPdf = file.type === "application/pdf";

    const previewUrl = isImage || isVideo ? URL.createObjectURL(file) : null;

    const formatSize = (bytes: number) => {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    const getFileIcon = () => {
        if (isPdf) {
            return (
                <svg className="w-16 h-16 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 3v6h6" />
                </svg>
            );
        }
        if (isAudio) {
            return (
                <svg className="w-16 h-16 text-wa-teal" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
                </svg>
            );
        }
        // Generic file
        return (
            <svg className="w-16 h-16 text-wa-text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
        );
    };

    const handleSend = () => {
        onSend(caption.trim());
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    return (
        <div className="absolute inset-0 z-50 bg-black/60 flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg flex flex-col overflow-hidden animate-scale-in">
                {/* Header */}
                <div className="px-4 py-3 flex items-center justify-between border-b border-wa-border/50">
                    <h3 className="font-semibold text-wa-text-primary text-sm">
                        Send {isImage ? "Photo" : isVideo ? "Video" : isAudio ? "Audio" : "File"}
                    </h3>
                    <button
                        onClick={onCancel}
                        className="p-1 rounded-lg hover:bg-wa-panel-bg text-wa-text-secondary"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Preview Area */}
                <div className="flex-1 flex items-center justify-center p-4 bg-gray-50 min-h-[200px] max-h-[400px]">
                    {isImage && previewUrl ? (
                        <img
                            src={previewUrl}
                            alt="Preview"
                            className="max-w-full max-h-[360px] rounded-lg object-contain"
                        />
                    ) : isVideo && previewUrl ? (
                        <video
                            src={previewUrl}
                            controls
                            className="max-w-full max-h-[360px] rounded-lg"
                        />
                    ) : (
                        <div className="flex flex-col items-center gap-3 py-6">
                            {getFileIcon()}
                            <div className="text-center">
                                <p className="font-medium text-wa-text-primary text-sm truncate max-w-[280px]">
                                    {file.name}
                                </p>
                                <p className="text-xs text-wa-text-secondary mt-1">
                                    {formatSize(file.size)}
                                </p>
                            </div>
                        </div>
                    )}
                </div>

                {/* Caption Input */}
                <div className="px-4 py-3 border-t border-wa-border/50">
                    <input
                        ref={inputRef}
                        type="text"
                        value={caption}
                        onChange={(e) => setCaption(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder={isImage ? "Add a caption..." : "Add a message..."}
                        className="w-full px-4 py-2.5 rounded-xl bg-wa-panel-bg text-sm outline-none focus:ring-2 focus:ring-wa-teal-light/20"
                        autoFocus
                    />
                </div>

                {/* Action Buttons */}
                <div className="px-4 py-3 border-t border-wa-border/30 flex items-center justify-between">
                    <div className="text-xs text-wa-text-secondary">
                        {formatSize(file.size)} · {file.name.split('.').pop()?.toUpperCase()}
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={onCancel}
                            className="px-4 py-2 rounded-xl text-sm text-wa-text-secondary hover:bg-wa-panel-bg transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleSend}
                            disabled={isSending}
                            className={clsx(
                                "px-6 py-2 rounded-xl text-sm font-medium transition-all flex items-center gap-2",
                                isSending
                                    ? "bg-wa-teal/50 text-white/70 cursor-not-allowed"
                                    : "bg-wa-teal text-white hover:bg-wa-teal-dark"
                            )}
                        >
                            {isSending ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    Sending...
                                </>
                            ) : (
                                <>
                                    Send
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                                    </svg>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
