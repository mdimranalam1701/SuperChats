import api from "./axios";

export const pushApi = {
    registerToken: (pushToken: string, platform: "ios" | "android") =>
        api.post("/push/register", { pushToken, platform }),

    unregisterToken: () => api.delete("/push/unregister"),
};
