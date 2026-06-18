import { useState, useEffect } from "react";
import { usersApi } from "../api/users";
import { User } from "../api/auth";
import { format } from "date-fns";
import toast from "react-hot-toast";

interface Props {
    userId: string;
    onClose: () => void;
}

export default function UserProfile({ userId, onClose }: Props) {
    const [profile, setProfile] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        loadProfile();
    }, [userId]);

    const loadProfile = async () => {
        setIsLoading(true);
        try {
            const { data } = await usersApi.getUserById(userId);
            setProfile(data.data);
        } catch {
            toast.error("Failed to load profile");
            onClose();
        } finally {
            setIsLoading(false);
        }
    };

    const getStatusText = () => {
        if (!profile) return "";
        if (profile.status === "online") return "Online";
        if (profile.lastSeen) {
            return `Last seen ${format(new Date(profile.lastSeen), "MMM d, yyyy h:mm a")}`;
        }
        return "Offline";
    };

    const getStatusColor = () => {
        if (!profile) return "bg-gray-400";
        switch (profile.status) {
            case "online":
                return "bg-wa-teal-light";
            case "away":
                return "bg-yellow-500";
            default:
                return "bg-gray-400";
        }
    };

    return (
        <div className="fixed right-0 top-0 bottom-0 w-[380px] bg-white border-l border-wa-border shadow-xl z-40 flex flex-col animate-slide-in">
            {/* Header */}
            <div className="px-4 py-3 border-b border-wa-border/50 flex items-center gap-3 bg-wa-header-bg">
                <button
                    onClick={onClose}
                    className="p-1 rounded-lg hover:bg-wa-panel-bg text-wa-text-secondary"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
                <h3 className="font-semibold text-wa-text-primary">Contact Info</h3>
            </div>

            {isLoading ? (
                <div className="flex-1 flex items-center justify-center">
                    <div className="animate-spin w-8 h-8 border-2 border-wa-teal border-t-transparent rounded-full" />
                </div>
            ) : profile ? (
                <div className="flex-1 overflow-y-auto">
                    {/* Profile Avatar & Name */}
                    <div className="px-4 py-8 text-center border-b border-wa-border/30">
                        {profile.profilePictureUrl ? (
                            <img
                                src={profile.profilePictureUrl}
                                alt={profile.displayName}
                                className="w-[200px] h-[200px] rounded-full mx-auto mb-4 object-cover"
                            />
                        ) : (
                            <div className="w-[200px] h-[200px] rounded-full bg-wa-teal flex items-center justify-center text-white text-5xl font-bold mx-auto mb-4">
                                {profile.displayName?.charAt(0).toUpperCase() || "?"}
                            </div>
                        )}
                        <h2 className="text-xl font-semibold text-wa-text-primary">
                            {profile.displayName}
                        </h2>
                        <p className="text-sm text-wa-text-secondary mt-1">
                            @{profile.username}
                        </p>
                    </div>

                    {/* About */}
                    <div className="px-4 py-4 border-b border-wa-border/30">
                        <h5 className="text-xs font-medium text-wa-text-secondary uppercase tracking-wider mb-2">
                            About
                        </h5>
                        <p className="text-sm text-wa-text-primary">
                            {profile.about || "Hey there! I am using Chat System."}
                        </p>
                    </div>

                    {/* Phone */}
                    <div className="px-4 py-4 border-b border-wa-border/30">
                        <h5 className="text-xs font-medium text-wa-text-secondary uppercase tracking-wider mb-2">
                            Phone
                        </h5>
                        <p className="text-sm text-wa-text-primary">
                            {profile.phoneNumber}
                        </p>
                    </div>

                    {/* Status */}
                    <div className="px-4 py-4 border-b border-wa-border/30">
                        <h5 className="text-xs font-medium text-wa-text-secondary uppercase tracking-wider mb-2">
                            Status
                        </h5>
                        <div className="flex items-center gap-2">
                            <span className={`w-2.5 h-2.5 rounded-full ${getStatusColor()}`} />
                            <span className="text-sm text-wa-text-primary">
                                {getStatusText()}
                            </span>
                        </div>
                    </div>

                    {/* Member Since */}
                    <div className="px-4 py-4 border-b border-wa-border/30">
                        <h5 className="text-xs font-medium text-wa-text-secondary uppercase tracking-wider mb-2">
                            Member Since
                        </h5>
                        <p className="text-sm text-wa-text-primary">
                            {format(new Date(profile.createdAt), "MMMM d, yyyy")}
                        </p>
                    </div>

                    {/* Encryption Info */}
                    <div className="px-4 py-4">
                        <div className="flex items-start gap-3 p-3 bg-wa-panel-bg rounded-lg">
                            <svg className="w-5 h-5 text-wa-teal flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                            </svg>
                            <div>
                                <p className="text-xs font-medium text-wa-text-primary">
                                    End-to-End Encrypted
                                </p>
                                <p className="text-[11px] text-wa-text-secondary mt-0.5">
                                    Messages are secured with E2EE. No one outside of this chat can read them.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            ) : null}
        </div>
    );
}
