import { useState, useRef } from "react";
import { statusApi } from "../api/status";
import { mediaApi } from "../api/media";
import toast from "react-hot-toast";
import clsx from "clsx";

interface Props {
    onClose: () => void;
    onCreated: () => void;
}

const BG_COLORS = [
    "#128C7E", "#075E54", "#25D366", "#34B7F1",
    "#8B5CF6", "#EC4899", "#F59E0B", "#EF4444",
    "#1E293B", "#7C3AED",
];

export default function StatusCreator({ onClose, onCreated }: Props) {
    const [mode, setMode] = useState<"select" | "image" | "text">("select");
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [caption, setCaption] = useState("");
    const [textValue, setTextValue] = useState("");
    const [bgColor, setBgColor] = useState(BG_COLORS[0]);
    const [isSending, setIsSending] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
            toast.error("Please select an image or video");
            return;
        }
        if (file.size > 50 * 1024 * 1024) {
            toast.error("File must be under 50MB");
            return;
        }

        setSelectedFile(file);
        setPreviewUrl(URL.createObjectURL(file));
        setMode(file.type.startsWith("image/") ? "image" : "image");
    };

    const handleSendImageStatus = async () => {
        if (!selectedFile) return;

        setIsSending(true);
        try {
            let publicUrl: string;
            try {
                publicUrl = await mediaApi.directUpload(selectedFile, "media");
            } catch {
                const { data } = await mediaApi.getPresignedUrl(
                    "message",
                    selectedFile.type,
                    selectedFile.size
                );
                const params = data.data;
                if (params.timestamp && params.signature && params.apiKey && params.folder) {
                    publicUrl = await mediaApi.uploadToCloudinary(selectedFile, params.uploadUrl, {
                        timestamp: params.timestamp,
                        signature: params.signature,
                        apiKey: params.apiKey,
                        folder: params.folder,
                    });
                } else {
                    throw new Error("Upload failed");
                }
            }

            await statusApi.createStatus({
                mediaUrl: publicUrl,
                mediaType: selectedFile.type.startsWith("image/") ? "image" : "video",
                caption: caption.trim() || undefined,
            });

            toast.success("Status updated!");
            onCreated();
            onClose();
        } catch (err: any) {
            toast.error(err?.message || "Failed to create status");
        } finally {
            setIsSending(false);
        }
    };

    const handleSendTextStatus = async () => {
        if (!textValue.trim()) return;

        setIsSending(true);
        try {
            // For text status, we create a simple colored image placeholder
            // or store as text with bgColor
            await statusApi.createStatus({
                mediaUrl: "text://status",
                mediaType: "text",
                caption: textValue.trim(),
                bgColor,
            });

            toast.success("Status updated!");
            onCreated();
            onClose();
        } catch (err: any) {
            toast.error(err?.message || "Failed to create status");
        } finally {
            setIsSending(false);
        }
    };

    // Select mode
    if (mode === "select") {
        return (
            <div className="fixed inset-0 z-[150] bg-black/60 flex items-center justify-center p-4 animate-fade-in">
                <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-scale-in">
                    <div className="px-6 py-4 border-b border-wa-border/30">
                        <h3 className="font-semibold text-wa-text-primary text-lg">Create Status</h3>
                        <p className="text-xs text-wa-text-secondary mt-0.5">Share a moment with your contacts</p>
                    </div>

                    <div className="p-6 space-y-3">
                        <button
                            onClick={() => fileInputRef.current?.click()}
                            className="w-full flex items-center gap-4 p-4 rounded-xl bg-wa-panel-bg hover:bg-gray-200 transition-colors text-left"
                        >
                            <div className="w-12 h-12 rounded-xl bg-wa-teal/10 flex items-center justify-center">
                                <svg className="w-6 h-6 text-wa-teal" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                            </div>
                            <div>
                                <p className="font-medium text-sm text-wa-text-primary">Photo / Video</p>
                                <p className="text-xs text-wa-text-secondary">Share an image or video (15s / 30s)</p>
                            </div>
                        </button>

                        <button
                            onClick={() => setMode("text")}
                            className="w-full flex items-center gap-4 p-4 rounded-xl bg-wa-panel-bg hover:bg-gray-200 transition-colors text-left"
                        >
                            <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center">
                                <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                            </div>
                            <div>
                                <p className="font-medium text-sm text-wa-text-primary">Text</p>
                                <p className="text-xs text-wa-text-secondary">Share a text update with colored background</p>
                            </div>
                        </button>
                    </div>

                    <div className="px-6 py-3 border-t border-wa-border/30">
                        <button
                            onClick={onClose}
                            className="w-full py-2.5 text-sm text-wa-text-secondary hover:text-wa-text-primary transition-colors"
                        >
                            Cancel
                        </button>
                    </div>

                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*,video/*"
                        onChange={handleFileSelect}
                        className="hidden"
                    />
                </div>
            </div>
        );
    }

    // Image preview mode
    if (selectedFile && previewUrl) {
        const isVideo = selectedFile.type.startsWith("video/");

        return (
            <div className="fixed inset-0 z-[150] bg-black flex items-center justify-center animate-fade-in">
                <div className="relative w-full h-full max-w-lg mx-auto flex flex-col">
                    {/* Header */}
                    <div className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-4 py-3 bg-gradient-to-b from-black/60 to-transparent">
                        <button
                            onClick={() => {
                                setMode("select");
                                setSelectedFile(null);
                                setPreviewUrl(null);
                                setCaption("");
                            }}
                            className="p-2 rounded-full hover:bg-white/10 text-white"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                            </svg>
                        </button>
                        <button
                            onClick={onClose}
                            className="p-2 rounded-full hover:bg-white/10 text-white"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>

                    {/* Preview */}
                    <div className="flex-1 flex items-center justify-center">
                        {isVideo ? (
                            <video src={previewUrl} controls className="max-w-full max-h-full" />
                        ) : (
                            <img src={previewUrl} alt="" className="max-w-full max-h-full object-contain" />
                        )}
                    </div>

                    {/* Bottom bar */}
                    <div className="absolute bottom-0 left-0 right-0 z-30 p-4 bg-gradient-to-t from-black/60 to-transparent">
                        <div className="flex items-center gap-2">
                            <input
                                type="text"
                                value={caption}
                                onChange={(e) => setCaption(e.target.value)}
                                placeholder="Add a caption..."
                                className="flex-1 px-4 py-2.5 rounded-full bg-white/15 backdrop-blur-sm text-white text-sm placeholder:text-white/50 outline-none focus:bg-white/20"
                            />
                            <button
                                onClick={handleSendImageStatus}
                                disabled={isSending}
                                className="w-11 h-11 rounded-full bg-wa-teal flex items-center justify-center text-white hover:bg-wa-teal-dark transition-colors disabled:opacity-50"
                            >
                                {isSending ? (
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                ) : (
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                                    </svg>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Text status mode
    return (
        <div className="fixed inset-0 z-[150] flex flex-col animate-fade-in" style={{ backgroundColor: bgColor }}>
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3">
                <button
                    onClick={() => setMode("select")}
                    className="p-2 rounded-full hover:bg-white/10 text-white"
                >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                </button>
                <button
                    onClick={onClose}
                    className="p-2 rounded-full hover:bg-white/10 text-white"
                >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>

            {/* Text input */}
            <div className="flex-1 flex items-center justify-center px-8">
                <textarea
                    value={textValue}
                    onChange={(e) => setTextValue(e.target.value)}
                    placeholder="Type a status..."
                    className="w-full text-center text-white text-2xl font-medium bg-transparent outline-none resize-none placeholder:text-white/40"
                    autoFocus
                    rows={4}
                />
            </div>

            {/* Color picker & send */}
            <div className="px-4 py-4">
                <div className="flex items-center gap-2 justify-center mb-4">
                    {BG_COLORS.map((c) => (
                        <button
                            key={c}
                            onClick={() => setBgColor(c)}
                            className={clsx(
                                "w-7 h-7 rounded-full border-2 transition-transform",
                                bgColor === c ? "border-white scale-110" : "border-transparent hover:scale-105"
                            )}
                            style={{ backgroundColor: c }}
                        />
                    ))}
                </div>
                <button
                    onClick={handleSendTextStatus}
                    disabled={!textValue.trim() || isSending}
                    className="w-full py-3 rounded-xl bg-white/20 text-white font-medium text-sm hover:bg-white/30 transition-colors disabled:opacity-40"
                >
                    {isSending ? "Posting..." : "Post Status"}
                </button>
            </div>
        </div>
    );
}
