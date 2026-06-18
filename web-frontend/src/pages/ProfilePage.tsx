import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../stores/authStore";
import { usersApi } from "../api/users";
import { mediaApi } from "../api/media";
import toast from "react-hot-toast";

export default function ProfilePage() {
    const navigate = useNavigate();
    const { user, updateUser, logout } = useAuthStore();
    const [displayName, setDisplayName] = useState(user?.displayName || "");
    const [about, setAbout] = useState(user?.about || "Hey there! I am using WeChat");
    const [isEditingName, setIsEditingName] = useState(false);
    const [isEditingAbout, setIsEditingAbout] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleSaveName = async () => {
        if (!displayName.trim() || displayName === user?.displayName) {
            setIsEditingName(false);
            return;
        }
        setIsSaving(true);
        try {
            const { data } = await usersApi.updateProfile({ displayName: displayName.trim() });
            updateUser(data.data);
            toast.success("Profile updated!");
            setIsEditingName(false);
        } catch {
            toast.error("Failed to update profile");
        } finally {
            setIsSaving(false);
        }
    };

    const handleSaveAbout = async () => {
        if (about === user?.about) {
            setIsEditingAbout(false);
            return;
        }
        setIsSaving(true);
        try {
            const { data } = await usersApi.updateProfile({ about: about.trim() });
            updateUser(data.data);
            toast.success("About updated!");
            setIsEditingAbout(false);
        } catch {
            toast.error("Failed to update about");
        } finally {
            setIsSaving(false);
        }
    };

    const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Validate file
        if (!file.type.startsWith("image/")) {
            toast.error("Please select an image file");
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            toast.error("Image must be under 5MB");
            return;
        }

        setIsUploading(true);
        try {
            // Try Cloudinary direct upload via backend
            let publicUrl: string;
            try {
                publicUrl = await mediaApi.directUpload(file, "profiles");
            } catch {
                // Fallback to signed upload
                const { data } = await mediaApi.getPresignedUrl("profile", file.type);
                const params = data.data;
                if (params.timestamp && params.signature && params.apiKey && params.folder) {
                    publicUrl = await mediaApi.uploadToCloudinary(file, params.uploadUrl, {
                        timestamp: params.timestamp,
                        signature: params.signature,
                        apiKey: params.apiKey,
                        folder: params.folder,
                    });
                } else {
                    throw new Error("Upload failed");
                }
            }

            const { data: updated } = await usersApi.updateProfile({ profilePictureUrl: publicUrl });
            updateUser(updated.data);
            toast.success("Avatar updated!");
        } catch (err: any) {
            console.error("Avatar upload failed:", err);
            toast.error(err?.message || "Failed to upload avatar");
        } finally {
            setIsUploading(false);
        }
    };

    const handleRemoveAvatar = async () => {
        try {
            const { data } = await usersApi.updateProfile({ profilePictureUrl: null });
            updateUser(data.data);
            toast.success("Avatar removed");
        } catch {
            toast.error("Failed to remove avatar");
        }
    };

    const handleStatusChange = async (status: "online" | "away") => {
        try {
            const { data } = await usersApi.updateProfile({ status });
            updateUser(data.data);
            toast.success(`Status set to ${status}`);
        } catch {
            toast.error("Failed to update status");
        }
    };

    if (!user) return null;

    return (
        <div className="h-screen bg-wa-panel-bg flex flex-col items-center p-4 overflow-y-auto">
            <div className="w-full max-w-lg">
                {/* Back to Chat button — prominent at top */}
                <button
                    onClick={() => navigate("/")}
                    className="flex items-center gap-2 mb-4 px-4 py-2.5 rounded-xl bg-white shadow-sm border border-wa-border/50 text-wa-text-primary hover:bg-wa-hover transition-colors group"
                >
                    <svg className="w-5 h-5 text-wa-teal group-hover:-translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                    </svg>
                    <span className="text-sm font-medium">Back to Chat</span>
                </button>

                <div className="bg-white rounded-2xl shadow-sm border border-wa-border/50 overflow-hidden">
                    {/* Header banner */}
                    <div className="h-28 bg-gradient-to-r from-wa-teal to-wa-teal-dark relative">
                        <div className="absolute -bottom-12 left-1/2 -translate-x-1/2">
                            <div className="relative">
                                <div className="w-24 h-24 rounded-full border-4 border-white bg-wa-teal flex items-center justify-center text-white text-3xl font-bold shadow-lg overflow-hidden">
                                    {user.profilePictureUrl ? (
                                        <img
                                            src={user.profilePictureUrl}
                                            alt={user.displayName}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        user.displayName?.charAt(0).toUpperCase()
                                    )}
                                </div>
                                {/* Camera icon — always visible */}
                                <button
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={isUploading}
                                    className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-wa-teal border-2 border-white flex items-center justify-center text-white shadow-md hover:bg-wa-teal-dark transition-colors"
                                    title="Change profile photo"
                                >
                                    {isUploading ? (
                                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    ) : (
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                                        </svg>
                                    )}
                                </button>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/*"
                                    onChange={handleAvatarUpload}
                                    className="hidden"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Profile info */}
                    <div className="pt-16 pb-6 px-6 space-y-6">
                        {/* Edit / Remove avatar buttons */}
                        <div className="flex items-center justify-center gap-3">
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                disabled={isUploading}
                                className="text-xs text-wa-teal hover:text-wa-teal-dark hover:underline font-medium"
                            >
                                {isUploading ? "Uploading..." : user.profilePictureUrl ? "Change photo" : "Upload photo"}
                            </button>
                            {user.profilePictureUrl && (
                                <>
                                    <span className="text-wa-border">|</span>
                                    <button
                                        onClick={handleRemoveAvatar}
                                        className="text-xs text-red-500 hover:text-red-700 hover:underline"
                                    >
                                        Remove photo
                                    </button>
                                </>
                            )}
                        </div>

                        {/* Display Name */}
                        <div className="text-center">
                            {isEditingName ? (
                                <div className="flex items-center gap-2 justify-center">
                                    <input
                                        type="text"
                                        value={displayName}
                                        onChange={(e) => setDisplayName(e.target.value)}
                                        onKeyDown={(e) => e.key === "Enter" && handleSaveName()}
                                        className="px-3 py-1.5 rounded-lg border border-wa-border focus:border-wa-teal-light focus:ring-2 focus:ring-wa-teal-light/20 outline-none text-center text-lg font-semibold"
                                        maxLength={50}
                                        autoFocus
                                    />
                                    <button
                                        onClick={handleSaveName}
                                        disabled={isSaving}
                                        className="px-3 py-1.5 bg-wa-teal text-white rounded-lg text-sm hover:bg-wa-teal-dark"
                                    >
                                        {isSaving ? "..." : "Save"}
                                    </button>
                                    <button
                                        onClick={() => {
                                            setIsEditingName(false);
                                            setDisplayName(user.displayName);
                                        }}
                                        className="px-3 py-1.5 bg-gray-100 text-wa-text-secondary rounded-lg text-sm hover:bg-gray-200"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            ) : (
                                <div className="flex items-center gap-2 justify-center">
                                    <h1 className="text-xl font-bold text-wa-text-primary">
                                        {user.displayName}
                                    </h1>
                                    <button
                                        onClick={() => setIsEditingName(true)}
                                        className="p-1 text-wa-text-light hover:text-wa-teal rounded"
                                        title="Edit name"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                        </svg>
                                    </button>
                                </div>
                            )}
                            <p className="text-wa-text-secondary text-sm mt-1">
                                @{user.username}
                            </p>
                        </div>

                        {/* Status selector */}
                        <div className="flex items-center justify-center gap-3">
                            <span className="text-sm text-wa-text-secondary">Status:</span>
                            {(["online", "away"] as const).map((s) => (
                                <button
                                    key={s}
                                    onClick={() => handleStatusChange(s)}
                                    className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors ${user.status === s
                                        ? s === "online"
                                            ? "bg-green-100 text-green-700 border border-green-300"
                                            : "bg-yellow-100 text-yellow-700 border border-yellow-300"
                                        : "bg-gray-100 text-wa-text-secondary hover:bg-gray-200"
                                        }`}
                                >
                                    {s === "online" ? "🟢 Online" : "🟡 Away"}
                                </button>
                            ))}
                        </div>

                        {/* Info cards */}
                        <div className="space-y-3">
                            <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-wa-panel-bg">
                                <svg className="w-5 h-5 text-wa-text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                                </svg>
                                <div>
                                    <p className="text-xs text-wa-text-secondary">Phone</p>
                                    <p className="text-sm font-medium text-wa-text-primary">{user.phoneNumber}</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-wa-panel-bg">
                                <svg className="w-5 h-5 text-wa-text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                </svg>
                                <div>
                                    <p className="text-xs text-wa-text-secondary">Username</p>
                                    <p className="text-sm font-medium text-wa-text-primary">@{user.username}</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-wa-panel-bg">
                                <svg className="w-5 h-5 text-wa-text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                </svg>
                                <div>
                                    <p className="text-xs text-wa-text-secondary">E2EE</p>
                                    <p className="text-sm font-medium text-wa-text-primary">
                                        {user.e2eePublicKey ? "✅ Keys registered" : "⚠️ Not configured"}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-wa-panel-bg">
                                <svg className="w-5 h-5 text-wa-text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                                <div>
                                    <p className="text-xs text-wa-text-secondary">Member since</p>
                                    <p className="text-sm font-medium text-wa-text-primary">
                                        {new Date(user.createdAt).toLocaleDateString("en-US", {
                                            year: "numeric",
                                            month: "long",
                                            day: "numeric",
                                        })}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Logout */}
                        <button
                            onClick={logout}
                            className="w-full py-3 text-red-500 hover:bg-red-50 rounded-xl transition-colors text-sm font-medium"
                        >
                            Log Out
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
