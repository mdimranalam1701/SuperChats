/** @type {import('tailwindcss').Config} */
export default {
    content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
    darkMode: "class",
    theme: {
        extend: {
            colors: {
                wa: {
                    /* ── WhatsApp signature palette ── */
                    "teal-dark": "#075E54",
                    "teal": "#128C7E",
                    "teal-light": "#25D366",
                    "green-light": "#DCF8C6",
                    "blue-check": "#53BDEB",
                    "blue-light": "#34B7F1",
                    /* ── Surfaces ── */
                    "chat-bg": "#E5DDD5",
                    "sidebar-bg": "#FFFFFF",
                    "header-bg": "#F0F2F5",
                    "panel-bg": "#F0F2F5",
                    "input-bg": "#FFFFFF",
                    "hover": "#F5F6F6",
                    /* ── Bubbles ── */
                    "bubble-out": "#D9FDD3",
                    "bubble-in": "#FFFFFF",
                    "bubble-out-dark": "#005C4B",
                    "bubble-in-dark": "#202C33",
                    /* ── Text ── */
                    "text-primary": "#111B21",
                    "text-secondary": "#667781",
                    "text-light": "#8696A0",
                    "text-time": "#667781",
                    /* ── Borders ── */
                    "border": "#E9EDEF",
                    "border-light": "#F0F2F5",
                    /* ── Accents ── */
                    "unread": "#25D366",
                    "danger": "#EA0038",
                    "dropdown-bg": "#233138",
                },
            },
            backgroundImage: {
                "chat-pattern": `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23c8c6c4' fill-opacity='0.15'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
            },
            animation: {
                "slide-in": "slideIn 0.25s ease-out",
                "slide-up": "slideUp 0.3s ease-out",
                "fade-in": "fadeIn 0.2s ease-out",
                "bounce-dot": "bounceDot 1.4s infinite ease-in-out both",
                "scale-in": "scaleIn 0.15s ease-out",
                "pop": "pop 0.2s ease-out",
            },
            keyframes: {
                slideIn: {
                    "0%": { transform: "translateX(100%)", opacity: "0" },
                    "100%": { transform: "translateX(0)", opacity: "1" },
                },
                slideUp: {
                    "0%": { transform: "translateY(20px)", opacity: "0" },
                    "100%": { transform: "translateY(0)", opacity: "1" },
                },
                fadeIn: {
                    "0%": { opacity: "0" },
                    "100%": { opacity: "1" },
                },
                bounceDot: {
                    "0%, 80%, 100%": { transform: "scale(0)" },
                    "40%": { transform: "scale(1)" },
                },
                scaleIn: {
                    "0%": { transform: "scale(0.95)", opacity: "0" },
                    "100%": { transform: "scale(1)", opacity: "1" },
                },
                pop: {
                    "0%": { transform: "scale(0.8)", opacity: "0" },
                    "70%": { transform: "scale(1.05)" },
                    "100%": { transform: "scale(1)", opacity: "1" },
                },
            },
            boxShadow: {
                "wa": "0 1px 3px rgba(11,20,26,0.08)",
                "wa-lg": "0 2px 12px rgba(11,20,26,0.13)",
                "wa-xl": "0 8px 25px rgba(11,20,26,0.15)",
            },
        },
    },
    plugins: [],
};
