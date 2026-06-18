import express, { Application } from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import morgan from "morgan";
import mongoose from "mongoose";
import path from "path";
import { config } from "./config/index.js";
import { errorHandler } from "./utils/errors.js";
import { apiRouter } from "./routes/index.js";

/* ── Express App Factory ────────────────────────────── */
export function createApp(): Application {
    const app = express();

    /* ── Security ──────────────────────────────────── */
    app.use(helmet());
    app.use(
        cors({
            origin: config.cors.origin === "*" ? true : config.cors.origin,
            credentials: true,
            methods: ["GET", "POST", "PATCH", "PUT", "DELETE"],
            allowedHeaders: ["Content-Type", "Authorization"],
        })
    );

    /* ── Request Parsing ───────────────────────────── */
    app.use(express.json({ limit: "1mb" }));
    app.use(express.urlencoded({ extended: true, limit: "1mb" }));

    /* ── Compression ───────────────────────────────── */
    app.use(compression());

    /* ── Logging ───────────────────────────────────── */
    if (config.nodeEnv !== "test") {
        app.use(morgan(config.nodeEnv === "production" ? "combined" : "dev"));
    }

    /* ── Health Check (with DB status) ──────────────── */
    app.get("/health", async (_req, res) => {
        const dbState = mongoose.connection.readyState;
        const dbStates: Record<number, string> = {
            0: "disconnected",
            1: "connected",
            2: "connecting",
            3: "disconnecting",
        };
        const isHealthy = dbState === 1;
        res.status(isHealthy ? 200 : 503).json({
            status: isHealthy ? "ok" : "degraded",
            uptime: process.uptime(),
            database: {
                status: dbStates[dbState] || "unknown",
                readyState: dbState,
            },
            timestamp: new Date().toISOString(),
        });
    });

    /* ── API Routes ────────────────────────────────── */
    app.use(config.apiPrefix, apiRouter);
    /* ── Static file serving for local uploads ──── */
    app.use("/uploads", express.static(path.resolve(process.cwd(), "uploads")));
    /* ── 404 Catch-All ─────────────────────────────── */
    app.use((_req, res) => {
        res.status(404).json({ success: false, error: "Route not found" });
    });

    /* ── Global Error Handler ──────────────────────── */
    app.use(errorHandler);

    return app;
}
