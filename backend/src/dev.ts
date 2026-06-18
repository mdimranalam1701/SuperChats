/**
 * Development server with in-memory MongoDB.
 * Use this when your local MongoDB is incompatible or not installed.
 *
 * Usage: npx tsx src/dev.ts
 */
import { MongoMemoryServer } from "mongodb-memory-server";
import http from "http";
import { createApp } from "./app.js";
import { config } from "./config/index.js";
import mongoose from "mongoose";
import { initializeSocket } from "./socket/index.js";

async function bootstrap() {
    /* ── In-Memory MongoDB ──────────────────────────── */
    console.log("[DEV] Starting in-memory MongoDB...");
    const mongod = await MongoMemoryServer.create({
        instance: { port: 27017 },
    });
    const uri = mongod.getUri();
    console.log(`[DEV] MongoDB running at ${uri}`);

    // Override the mongoose connection
    await mongoose.connect(uri, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5_000,
        socketTimeoutMS: 45_000,
    });
    console.log("[DEV] Database connected");

    /* ── HTTP Server ────────────────────────────────── */
    const app = createApp();
    const server = http.createServer(app);

    /* ── WebSocket ──────────────────────────────────── */
    initializeSocket(server);
    console.log("[DEV] Socket.io initialized");

    /* ── Start ──────────────────────────────────────── */
    server.listen(config.port, () => {
        console.log(`\n[DEV] ═══════════════════════════════════════════`);
        console.log(`[DEV]  Server running on port ${config.port}`);
        console.log(`[DEV]  API:      http://localhost:${config.port}/api/v1`);
        console.log(`[DEV]  Health:   http://localhost:${config.port}/health`);
        console.log(`[DEV]  Socket:   ws://localhost:${config.port}`);
        console.log(`[DEV] ═══════════════════════════════════════════\n`);
    });

    /* ── Graceful Shutdown ──────────────────────────── */
    const shutdown = async (signal: string) => {
        console.log(`\n[DEV] ${signal} received — shutting down`);
        server.close(async () => {
            await mongoose.disconnect();
            await mongod.stop();
            console.log("[DEV] Closed all connections");
            process.exit(0);
        });
        setTimeout(() => process.exit(1), 10_000);
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
}

bootstrap().catch((err) => {
    console.error("[DEV] Fatal error:", err);
    process.exit(1);
});
