import { useState, useEffect, useRef, useCallback } from "react";
import { Status, StatusGroup, statusApi } from "../api/status";
import { User } from "../api/auth";
import { format } from "date-fns";
import clsx from "clsx";

interface Props {
    /** Initial group to view — either a StatusGroup (contacts) or own statuses */
    initialGroup: StatusGroup | { user: User; statuses: Status[] };
    /** All groups for prev/next navigation */
    allGroups: (StatusGroup | { user: User; statuses: Status[] })[];
    initialIndex?: number;
    onClose: () => void;
    onGroupChange?: (direction: "next" | "prev") => void;
}

const IMAGE_DURATION = 15000; // 15 seconds
const VIDEO_MAX_DURATION = 30000; // 30 seconds

export default function StatusViewer({
    initialGroup,
    allGroups,
    initialIndex = 0,
    onClose,
}: Props) {
    const [currentGroup, setCurrentGroup] = useState(initialGroup);
    const [currentIndex, setCurrentIndex] = useState(initialIndex);
    const [progress, setProgress] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const [isVideoReady, setIsVideoReady] = useState(false);
    const progressRef = useRef<ReturnType<typeof setInterval>>();
    const videoRef = useRef<HTMLVideoElement>(null);

    const currentStatus = currentGroup.statuses[currentIndex];
    const isOwn = currentGroup.user._id === "";

    // Mark as viewed
    useEffect(() => {
        if (currentStatus && !isOwn) {
            statusApi.viewStatus(currentStatus._id).catch(() => { });
        }
    }, [currentStatus, isOwn]);

    // Auto-progress for images
    useEffect(() => {
        if (isPaused) return;
        if (currentStatus?.mediaType === "video") return; // Video controls its own timing
        if (currentStatus?.mediaType === "text") {
            // Text status: 15 seconds
        }

        const duration =
            currentStatus?.mediaType === "image" || currentStatus?.mediaType === "text"
                ? IMAGE_DURATION
                : IMAGE_DURATION;

        const interval = 50; // Update every 50ms
        const increment = (interval / duration) * 100;

        setProgress(0);
        progressRef.current = setInterval(() => {
            setProgress((prev) => {
                if (prev >= 100) {
                    clearInterval(progressRef.current);
                    goNext();
                    return 100;
                }
                return prev + increment;
            });
        }, interval);

        return () => {
            if (progressRef.current) clearInterval(progressRef.current);
        };
    }, [currentIndex, currentGroup, isPaused]);

    // Video progress
    useEffect(() => {
        if (currentStatus?.mediaType !== "video" || !videoRef.current) return;

        const video = videoRef.current;
        const handleTimeUpdate = () => {
            const maxDuration = Math.min(video.duration, VIDEO_MAX_DURATION / 1000);
            setProgress((video.currentTime / maxDuration) * 100);

            if (video.currentTime >= maxDuration) {
                video.pause();
                goNext();
            }
        };

        const handleLoaded = () => {
            setIsVideoReady(true);
            video.play().catch(() => { });
        };

        video.addEventListener("timeupdate", handleTimeUpdate);
        video.addEventListener("loadeddata", handleLoaded);

        return () => {
            video.removeEventListener("timeupdate", handleTimeUpdate);
            video.removeEventListener("loadeddata", handleLoaded);
        };
    }, [currentIndex, currentGroup]);

    const goNext = useCallback(() => {
        if (progressRef.current) clearInterval(progressRef.current);

        if (currentIndex < currentGroup.statuses.length - 1) {
            // Next status in same group
            setCurrentIndex((prev) => prev + 1);
        } else {
            // Next group
            const groupIdx = allGroups.findIndex(
                (g) => g.user._id === currentGroup.user._id
            );
            if (groupIdx < allGroups.length - 1) {
                setCurrentGroup(allGroups[groupIdx + 1]);
                setCurrentIndex(0);
            } else {
                onClose();
            }
        }
    }, [currentIndex, currentGroup, allGroups, onClose]);

    const goPrev = useCallback(() => {
        if (progressRef.current) clearInterval(progressRef.current);

        if (currentIndex > 0) {
            setCurrentIndex((prev) => prev - 1);
        } else {
            // Previous group
            const groupIdx = allGroups.findIndex(
                (g) => g.user._id === currentGroup.user._id
            );
            if (groupIdx > 0) {
                const prevGroup = allGroups[groupIdx - 1];
                setCurrentGroup(prevGroup);
                setCurrentIndex(prevGroup.statuses.length - 1);
            }
        }
    }, [currentIndex, currentGroup, allGroups]);

    // Keyboard navigation
    useEffect(() => {
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === "ArrowRight" || e.key === " ") goNext();
            else if (e.key === "ArrowLeft") goPrev();
            else if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    }, [goNext, goPrev, onClose]);

    if (!currentStatus) return null;

    return (
        <div
            className="fixed inset-0 z-[200] bg-black flex items-center justify-center"
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            {/* Left tap area */}
            <div
                className="absolute left-0 top-0 w-1/3 h-full z-20 cursor-pointer"
                onClick={(e) => {
                    e.stopPropagation();
                    goPrev();
                }}
            />

            {/* Right tap area */}
            <div
                className="absolute right-0 top-0 w-1/3 h-full z-20 cursor-pointer"
                onClick={(e) => {
                    e.stopPropagation();
                    goNext();
                }}
            />

            {/* Center area — pause on hold */}
            <div
                className="absolute left-1/3 top-0 w-1/3 h-full z-10"
                onPointerDown={() => setIsPaused(true)}
                onPointerUp={() => setIsPaused(false)}
            />

            {/* Content */}
            <div className="relative w-full h-full max-w-lg mx-auto flex flex-col">
                {/* Progress bars */}
                <div className="absolute top-0 left-0 right-0 z-30 flex gap-1 px-3 pt-3">
                    {currentGroup.statuses.map((_, idx) => (
                        <div key={idx} className="flex-1 h-[3px] bg-white/30 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-white rounded-full transition-all duration-100 ease-linear"
                                style={{
                                    width:
                                        idx < currentIndex
                                            ? "100%"
                                            : idx === currentIndex
                                                ? `${progress}%`
                                                : "0%",
                                }}
                            />
                        </div>
                    ))}
                </div>

                {/* Header */}
                <div className="absolute top-6 left-0 right-0 z-30 flex items-center gap-3 px-4">
                    {/* User avatar */}
                    {currentGroup.user.profilePictureUrl ? (
                        <img
                            src={currentGroup.user.profilePictureUrl}
                            alt=""
                            className="w-10 h-10 rounded-full object-cover border-2 border-white/50"
                        />
                    ) : (
                        <div className="w-10 h-10 rounded-full bg-wa-teal flex items-center justify-center text-white font-semibold border-2 border-white/50">
                            {currentGroup.user.displayName?.charAt(0).toUpperCase()}
                        </div>
                    )}
                    <div className="flex-1 min-w-0">
                        <h4 className="text-white text-sm font-semibold truncate drop-shadow">
                            {currentGroup.user.displayName}
                        </h4>
                        <p className="text-white/70 text-xs">
                            {format(new Date(currentStatus.createdAt), "MMM d, h:mm a")}
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-full hover:bg-white/10 text-white transition-colors"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Status content */}
                <div className="flex-1 flex items-center justify-center">
                    {currentStatus.mediaType === "image" ? (
                        <img
                            src={currentStatus.mediaUrl}
                            alt=""
                            className="max-w-full max-h-full object-contain"
                        />
                    ) : currentStatus.mediaType === "video" ? (
                        <video
                            ref={videoRef}
                            src={currentStatus.mediaUrl}
                            className="max-w-full max-h-full object-contain"
                            playsInline
                            muted={false}
                        />
                    ) : (
                        // Text status
                        <div
                            className="w-full h-full flex items-center justify-center p-8"
                            style={{ backgroundColor: currentStatus.bgColor || "#128C7E" }}
                        >
                            <p className="text-white text-xl font-medium text-center whitespace-pre-wrap">
                                {currentStatus.caption}
                            </p>
                        </div>
                    )}
                </div>

                {/* Caption */}
                {currentStatus.caption && currentStatus.mediaType !== "text" && (
                    <div className="absolute bottom-8 left-0 right-0 z-30 px-4">
                        <p className="text-white text-sm text-center drop-shadow bg-black/30 rounded-xl px-4 py-2 backdrop-blur-sm">
                            {currentStatus.caption}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
