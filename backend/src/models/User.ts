import mongoose, { Schema, Model } from "mongoose";
import bcrypt from "bcryptjs";
import { IUser } from "../types/index.js";

const userSchema = new Schema<IUser>(
    {
        phoneNumber: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            match: /^\+[1-9]\d{1,14}$/,
        },
        username: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            minlength: 3,
            maxlength: 30,
            lowercase: true,
            match: /^[a-z0-9_.]+$/,
        },
        displayName: {
            type: String,
            required: true,
            trim: true,
            maxlength: 50,
        },
        about: {
            type: String,
            default: "Hey there! I am using WeChat",
            maxlength: 140,
        },
        profilePictureUrl: {
            type: String,
            default: null,
        },
        status: {
            type: String,
            enum: ["online", "offline", "away"],
            default: "offline",
        },
        lastSeen: {
            type: Date,
            default: Date.now,
        },
        passwordHash: {
            type: String,
            required: true,
            select: false, // Exclude from queries by default
        },
        refreshToken: {
            type: String,
            select: false,
        },
        /* ── E2EE Public Key ────────────────────────── */
        e2eePublicKey: {
            type: String,
            default: null,
        },
        /* ── Push Notifications ─────────────────────── */
        pushToken: {
            type: String,
            default: null,
            select: false,
        },
        pushPlatform: {
            type: String,
            enum: ["ios", "android", null],
            default: null,
            select: false,
        },
    },
    {
        timestamps: true,
        toJSON: {
            transform(_doc, ret) {
                delete ret.passwordHash;
                delete ret.refreshToken;
                delete ret.__v;
                return ret;
            },
        },
    }
);

/* ── Indexes for hot queries ─────────────────────── */
userSchema.index({ username: 1 });
userSchema.index({ phoneNumber: 1 });
userSchema.index({ status: 1, lastSeen: -1 });

/* ── Pre-save hash ──────────────────────────────── */
userSchema.pre("save", async function (next) {
    if (!this.isModified("passwordHash")) return next();
    const salt = await bcrypt.genSalt(12);
    this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
    next();
});

/* ── Instance methods ───────────────────────────── */
userSchema.methods.comparePassword = async function (
    candidate: string
): Promise<boolean> {
    return bcrypt.compare(candidate, this.passwordHash);
};

// Extend model with the instance method
interface IUserMethods {
    comparePassword(candidate: string): Promise<boolean>;
}

type UserModel = Model<IUser, {}, IUserMethods>;

export const User = mongoose.model<IUser, UserModel>("User", userSchema);
