"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, errorMessage } from "@/lib/api";
import { saveSession } from "@/lib/session";
import Navbar from "@/utils/navbar";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import toast from "react-hot-toast";

/** Where to go after signing in. Only paths on this site, to prevent open redirects. */
function nextPath(): string {
    const next = new URLSearchParams(window.location.search).get("next");
    if (!next) return "/";
    const url = new URL(next, window.location.origin);
    return url.origin === window.location.origin ? url.pathname + url.search : "/";
}

export default function AuthPage() {
    const [isSignUp, setIsSignUp] = useState(false);
    const [email, setEmail] = useState("");
    const [role, setRole] = useState("");
    const [password, setPassword] = useState("");
    const [name, setName] = useState("");
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const router = useRouter();

    const toggleMode = () => {
        setIsSignUp(!isSignUp);
        setError("");
    };

    const togglePasswordVisibility = () => {
        setShowPassword(!showPassword);
    };

    const handleAuth = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError("");

        try {
            const session = isSignUp
                ? await api.signup({ name, email, role, password })
                : await api.login({ email, password });
            saveSession(session.token, session.user);
            toast.success(isSignUp ? "Account created." : "Signed in.");
            router.push(nextPath());
        } catch (err) {
            setError(errorMessage(err));
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <>
            <Navbar />
            <div className="min-h-screen flex items-center justify-center bg-[#F2EFE7] px-4">
                <div className="w-full max-w-md p-8 bg-white shadow-xl rounded-lg">
                    <h2 className="text-2xl font-bold text-center text-[#006A71]">
                        {isSignUp ? "Create an Account" : "Welcome Back"}
                    </h2>
                    <form
                        onSubmit={handleAuth}
                        className="mt-6 flex flex-col gap-4"
                    >
                        {isSignUp && (
                            <div>
                                <label
                                    htmlFor="name"
                                    className="text-sm font-medium text-gray-700 mb-1 block"
                                >
                                    Name
                                </label>
                                <input
                                    id="name"
                                    type="text"
                                    placeholder="Your full name"
                                    value={name}
                                    required
                                    onChange={(e) => setName(e.target.value)}
                                    className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-[#9ACBD0]"
                                />
                                <label
                                    htmlFor="role"
                                    className="text-sm font-medium text-gray-700 mb-1 block"
                                >
                                    Role
                                </label>
                                <input
                                    id="role"
                                    type="text"
                                    placeholder="Student, developer… (optional)"
                                    value={role}
                                    onChange={(e) => setRole(e.target.value)}
                                    className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-[#9ACBD0]"
                                />
                            </div>
                        )}

                        <div>
                            <label
                                htmlFor="email"
                                className="text-sm font-medium text-gray-700 mb-1 block"
                            >
                                Email
                            </label>
                            <input
                                id="email"
                                type="email"
                                placeholder="your@email.com"
                                value={email}
                                required
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-[#9ACBD0]"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="password"
                                className="text-sm font-medium text-gray-700 mb-1 block"
                            >
                                Password
                            </label>
                            <div className="relative">
                                <input
                                    id="password"
                                    type={showPassword ? "text" : "password"}
                                    placeholder="••••••••"
                                    minLength={isSignUp ? 8 : undefined}
                                    autoComplete={isSignUp ? "new-password" : "current-password"}
                                    value={password}
                                    required
                                    onChange={(e) =>
                                        setPassword(e.target.value)
                                    }
                                    className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-[#9ACBD0]"
                                />
                                <button
                                    type="button"
                                    onClick={togglePasswordVisibility}
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500"
                                >
                                    {showPassword ? (
                                        <FaEyeSlash size={16} />
                                    ) : (
                                        <FaEye size={16} />
                                    )}
                                </button>
                            </div>
                        </div>

                        {error && (
                            <p role="alert" className="text-red-700 text-sm">{error}</p>
                        )}

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="bg-gradient-to-r from-[#48A6A7] to-[#006A71] text-white py-2 rounded hover:shadow-md transition disabled:opacity-50"
                        >
                            {isLoading
                                ? "Please wait..."
                                : isSignUp
                                ? "Sign Up"
                                : "Sign In"}
                        </button>
                    </form>

                    <p className="mt-6 text-center text-sm text-[#006A71]">
                        {isSignUp
                            ? "Already have an account?"
                            : "Don't have an account?"}{" "}
                        <button
                            type="button"
                            onClick={toggleMode}
                            className="underline text-[#48A6A7] font-medium"
                        >
                            {isSignUp ? "Sign in" : "Sign up"}
                        </button>
                    </p>
                </div>
            </div>
        </>
    );
}