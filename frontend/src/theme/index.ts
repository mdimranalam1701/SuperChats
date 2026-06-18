/**
 * Design System — Color palette, typography, and spacing tokens.
 * Mirrors the backend's clean, accessible aesthetic.
 */

export const Colors = {
    /* ── Primary ───────────────────────────────────── */
    primary: "#4F46E5",        // Indigo-600 — main accent
    primaryLight: "#818CF8",   // Indigo-400 — hover / active states
    primaryDark: "#3730A3",    // Indigo-800 — pressed states

    /* ── Backgrounds ──────────────────────────────── */
    background: "#FFFFFF",
    surface: "#F9FAFB",        // Soft grey for list items
    surfaceElevated: "#F3F4F6",

    /* ── Text ─────────────────────────────────────── */
    textPrimary: "#111827",    // Jet black
    textSecondary: "#6B7280",  // Slate grey
    textTertiary: "#9CA3AF",   // Light grey
    textInverse: "#FFFFFF",

    /* ── Semantic ─────────────────────────────────── */
    success: "#10B981",        // Emerald green — online / read ticks
    warning: "#F59E0B",        // Amber
    error: "#EF4444",          // Red
    info: "#3B82F6",           // Blue

    /* ── Chat Bubbles ─────────────────────────────── */
    bubbleSent: "#4F46E5",     // Primary for sent
    bubbleReceived: "#F3F4F6", // Light grey for received
    bubbleSentText: "#FFFFFF",
    bubbleReceivedText: "#111827",

    /* ── Borders & Dividers ───────────────────────── */
    border: "#E5E7EB",
    divider: "#F3F4F6",

    /* ── Status ───────────────────────────────────── */
    online: "#10B981",
    offline: "#9CA3AF",
    away: "#F59E0B",
} as const;

export const Spacing = {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    xxxl: 32,
} as const;

export const FontSize = {
    xs: 10,
    sm: 12,
    md: 14,
    lg: 16,
    xl: 18,
    xxl: 22,
    xxxl: 28,
    hero: 34,
} as const;

export const BorderRadius = {
    sm: 6,
    md: 10,
    lg: 16,
    xl: 20,
    full: 9999,
} as const;

export const Shadows = {
    sm: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
    },
    md: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    lg: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 5,
    },
} as const;
