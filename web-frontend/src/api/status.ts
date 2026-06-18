import api from "./axios";
import { User } from "./auth";

export interface Status {
    _id: string;
    userId: User;
    mediaUrl: string;
    mediaType: "image" | "video" | "text";
    caption: string;
    bgColor: string | null;
    viewers: string[];
    expiresAt: string;
    createdAt: string;
}

export interface StatusGroup {
    user: User;
    statuses: Status[];
    hasUnviewed: boolean;
}

export interface StatusFeedResponse {
    own: Status[];
    contacts: StatusGroup[];
}

export const statusApi = {
    /** Get statuses from contacts + own */
    getFeed: () =>
        api.get<{ data: StatusFeedResponse }>("/status"),

    /** Get all statuses for a specific user */
    getUserStatuses: (userId: string) =>
        api.get<{ data: Status[] }>(`/status/user/${userId}`),

    /** Create a new status */
    createStatus: (payload: {
        mediaUrl: string;
        mediaType: "image" | "video" | "text";
        caption?: string;
        bgColor?: string | null;
    }) => api.post<{ data: Status }>("/status", payload),

    /** Mark a status as viewed */
    viewStatus: (statusId: string) =>
        api.post(`/status/${statusId}/view`),

    /** Delete a status */
    deleteStatus: (statusId: string) =>
        api.delete(`/status/${statusId}`),

    /** Get viewers of a status (owner only) */
    getViewers: (statusId: string) =>
        api.get<{ data: { viewers: User[]; viewCount: number } }>(`/status/${statusId}/viewers`),
};
