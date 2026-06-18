import api from "./axios";

export interface PresignedUrlResponse {
    uploadUrl: string;
    key: string;
    publicUrl: string;
    // Cloudinary signed params
    timestamp?: number;
    signature?: string;
    apiKey?: string;
    folder?: string;
}

export const mediaApi = {
    getPresignedUrl: (type: "profile" | "message", mimeType: string, fileSize?: number) =>
        api.get<{ data: PresignedUrlResponse }>("/media/presign", {
            params: { type, mimeType, fileSize },
        }),

    /**
     * Upload file to Cloudinary using signed upload params.
     * Returns the secure URL of the uploaded file.
     */
    uploadToCloudinary: async (
        file: File,
        uploadUrl: string,
        params: { timestamp: number; signature: string; apiKey: string; folder: string }
    ): Promise<string> => {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("timestamp", String(params.timestamp));
        formData.append("signature", params.signature);
        formData.append("api_key", params.apiKey);
        formData.append("folder", params.folder);

        const response = await fetch(uploadUrl, {
            method: "POST",
            body: formData,
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.error?.message || "Cloudinary upload failed");
        }

        const result = await response.json();
        return result.secure_url;
    },

    /**
     * Upload file via backend direct upload endpoint.
     * The backend uploads to Cloudinary and returns the URL.
     */
    directUpload: async (file: File, folder: "profiles" | "media"): Promise<string> => {
        const formData = new FormData();
        formData.append("file", file);

        const { data } = await api.post<{ data: { publicUrl: string } }>(
            `/media/upload/${folder}`,
            formData,
            {
                headers: { "Content-Type": "multipart/form-data" },
            }
        );

        return data.data.publicUrl;
    },
};
