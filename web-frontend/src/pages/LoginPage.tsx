import { useState, FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../stores/authStore";

export default function LoginPage() {
    const navigate = useNavigate();
    const { login, isLoading, error, clearError } = useAuthStore();
    const [identifier, setIdentifier] = useState("");
    const [password, setPassword] = useState("");

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        clearError();
        try {
            await login({ identifier, password });
            navigate("/");
        } catch {
            /* error handled in store */
        }
    };

    return (
        <div className="min-h-screen bg-wa-teal-dark flex flex-col">
            {/* Top band */}
            <div className="wa-header-gradient h-[220px] flex items-center justify-center">
                <div className="text-center">
                    <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-3 shadow-wa-lg">
                        <svg viewBox="0 0 24 24" className="w-9 h-9 text-wa-teal-dark" fill="currentColor">
                            <path d="M8.691 2.188C3.891 2.188 0 5.476 0 9.53c0 2.212 1.17 4.203 3.002 5.55a.59.59 0 0 1 .213.665l-.39 1.48c-.019.07-.048.141-.048.213 0 .163.13.295.29.295a.326.326 0 0 0 .167-.054l1.903-1.114a.864.864 0 0 1 .717-.098 10.16 10.16 0 0 0 2.837.403c.276 0 .543-.027.811-.05-.857-2.578.157-4.972 1.932-6.446 1.703-1.415 3.882-1.98 5.853-1.838-.576-3.583-4.196-6.348-8.596-6.348zM5.785 5.991c.642 0 1.162.529 1.162 1.18a1.17 1.17 0 0 1-1.162 1.178A1.17 1.17 0 0 1 4.623 7.17c0-.651.52-1.18 1.162-1.18zm5.813 0c.642 0 1.162.529 1.162 1.18a1.17 1.17 0 0 1-1.162 1.178 1.17 1.17 0 0 1-1.162-1.178c0-.651.52-1.18 1.162-1.18z" />
                        </svg>
                    </div>
                    <h1 className="text-xl font-medium text-white tracking-wide">WeChat</h1>
                </div>
            </div>

            {/* Form card */}
            <div className="flex-1 flex items-start justify-center -mt-10 px-4">
                <form
                    onSubmit={handleSubmit}
                    className="w-full max-w-md bg-white rounded-lg shadow-wa-xl p-6 space-y-5 animate-slide-up"
                >
                    <h2 className="text-lg font-medium text-wa-text-primary">Log in</h2>

                    {error && (
                        <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-2.5 rounded-md text-sm">
                            {error}
                        </div>
                    )}

                    <div className="relative">
                        <input
                            type="text"
                            placeholder="Phone or username"
                            value={identifier}
                            onChange={(e) => setIdentifier(e.target.value)}
                            className="w-full px-3 pt-5 pb-2 border-b-2 border-wa-border focus:border-wa-teal-light outline-none text-sm bg-transparent peer"
                            required
                            autoFocus
                        />
                        <label className="absolute left-3 top-1.5 text-[10px] text-wa-text-light peer-focus:text-wa-teal-light transition-colors">
                            Phone or Username
                        </label>
                    </div>

                    <div className="relative">
                        <input
                            type="password"
                            placeholder="Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full px-3 pt-5 pb-2 border-b-2 border-wa-border focus:border-wa-teal-light outline-none text-sm bg-transparent peer"
                            required
                        />
                        <label className="absolute left-3 top-1.5 text-[10px] text-wa-text-light peer-focus:text-wa-teal-light transition-colors">
                            Password
                        </label>
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full py-3 bg-wa-teal hover:bg-wa-teal-dark text-white font-medium rounded-full transition-all shadow-wa disabled:opacity-50 disabled:cursor-not-allowed uppercase text-sm tracking-wider"
                    >
                        {isLoading ? (
                            <span className="flex items-center justify-center gap-2">
                                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                Logging in...
                            </span>
                        ) : (
                            "Log in"
                        )}
                    </button>

                    <div className="text-center pt-2">
                        <span className="text-sm text-wa-text-secondary">New to WeChat? </span>
                        <button
                            type="button"
                            onClick={() => navigate("/register")}
                            className="text-sm text-wa-teal font-medium hover:underline"
                        >
                            Create account
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
