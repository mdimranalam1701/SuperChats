import mongoose from "mongoose";
import { config } from "./index.js";

let isConnected = false;

export async function connectDB(): Promise<typeof mongoose> {
    if (isConnected) {
        return mongoose;
    }

    const opts = {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5_000,
        socketTimeoutMS: 45_000,
    };

    mongoose.set("strictQuery", true);

    mongoose.connection.on("connected", () => {
        console.log("[DB] MongoDB connected");
    });

    mongoose.connection.on("error", (err) => {
        console.error("[DB] MongoDB connection error:", err);
    });

    mongoose.connection.on("disconnected", () => {
        console.warn("[DB] MongoDB disconnected");
        isConnected = false;
    });

    // Graceful shutdown
    process.on("SIGINT", async () => {
        await mongoose.connection.close();
        console.log("[DB] MongoDB connection closed (SIGINT)");
        process.exit(0);
    });

    const conn = await mongoose.connect(config.mongo.uri, opts);
    isConnected = true;
    return conn;
}

export async function disconnectDB(): Promise<void> {
    if (!isConnected) return;
    await mongoose.connection.close();
    isConnected = false;
    console.log("[DB] MongoDB connection closed");
}
