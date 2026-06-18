import http from "http";
import { createApp } from "./app.js";
import { config } from "./config/index.js";
import { connectDB } from "./config/db.js";
import { initializeSocket } from "./socket/index.js";

async function bootstrap(): Promise<void> {
    try {
        /* ── Database ─────────────────────────────── */
        await connectDB();
        console.log("[SERVER] Database connected");

        /* ── HTTP Server ──────────────────────────── */
        const app = createApp();
        const server = http.createServer(app);

        /* ── WebSocket ────────────────────────────── */
        initializeSocket(server);
        console.log("[SERVER] Socket.io initialized");

        /* ── Start ────────────────────────────────── */
        server.listen(config.port, () => {
            console.log(`[SERVER] Running on port ${config.port}`);
            console.log(`[SERVER] Environment: ${config.nodeEnv}`);
            console.log(`[SERVER] API prefix: ${config.apiPrefix}`);
        });

        /* ── Graceful Shutdown ────────────────────── */
        const shutdown = async (signal: string) => {
            console.log(`\n[SERVER] ${signal} received — shutting down gracefully`);
            server.close(async () => {
                const { disconnectDB } = await import("./config/db.js");
                await disconnectDB();
                console.log("[SERVER] Closed all connections");
                process.exit(0);
            });

            // Force kill after 10s
            setTimeout(() => {
                console.error("[SERVER] Forced shutdown after timeout");
                process.exit(1);
            }, 10_000);
        };

        process.on("SIGTERM", () => shutdown("SIGTERM"));
        process.on("SIGINT", () => shutdown("SIGINT"));
    } catch (err) {
        console.error("[SERVER] Fatal startup error:", err);
        process.exit(1);
    }
}

bootstrap();
