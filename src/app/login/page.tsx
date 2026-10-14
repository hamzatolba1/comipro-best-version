"use client";

import { createClient } from "@/lib/supabase/client";
import { isSafeRelativePath } from "@/lib/validation/shared";
import { Reveal } from "@/components/reveal";
import { SocialAuthButtons } from "@/components/auth/social-auth-buttons";
import Link from "next/link";
import { Mail, Lock, ArrowRight, User, Loader2 } from "lucide-react";
import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
    const router = useRouter();
    const supabase = createClient();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const message = useMemo(() => {
        if (typeof window === "undefined") return "";
        const params = new URLSearchParams(window.location.search);
        const urlMessage = params.get("message");
        if (urlMessage === "check-email") {
            return "Account created. Please check your email to confirm your account, then sign in.";
        }
        if (urlMessage === "password-updated") {
            return "Password updated. Sign in with your new password.";
        }
        return "";
    }, []);
    const nextPath = useMemo(() => {
        if (typeof window === "undefined") return "/dashboard";
        const value = new URLSearchParams(window.location.search).get("next");
        return isSafeRelativePath(value, "/dashboard");
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        const { error: signInError } = await supabase.auth.signInWithPassword({
            email,
            password,
        });

        if (signInError) {
            setError(
                signInError.message === "Invalid login credentials"
                    ? "Invalid login credentials. Check your email/password, or use Forgot password to reset it."
                    : signInError.message
            );
            setLoading(false);
        } else {
            router.push(nextPath);
            router.refresh();
        }
    };

    return (
        <main className="min-h-screen pt-20 flex bg-background">
            <div className="w-full lg:w-1/2 flex items-center justify-center p-8 sm:p-12 lg:p-24 relative overflow-y-auto">
                <div className="absolute top-4 left-4 bg-corporate-green/10 w-64 h-64 rounded-full blur-3xl opacity-50 pointer-events-none"></div>
                <div className="absolute bottom-4 right-4 bg-blue-500/10 w-64 h-64 rounded-full blur-3xl opacity-50 pointer-events-none"></div>

                <div className="w-full max-w-md relative z-10">
                    <Reveal>
                        <div className="mb-10 text-center lg:text-left">
                            <h1 className="text-4xl font-bold tracking-tight mb-3">Welcome Back</h1>
                            <p className="text-muted-foreground">Sign in to manage your professional services and dashboard.</p>
                        </div>
                    </Reveal>

                    <Reveal delay={0.1}>
                        <div className="mb-6">
                            <SocialAuthButtons nextPath={nextPath} mode="login" />
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-foreground/80" htmlFor="email">Email address</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-muted-foreground">
                                            <Mail className="h-5 w-5" />
                                        </div>
                                        <input
                                            id="email"
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            placeholder="you@company.com"
                                            className="w-full pl-10 pr-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-corporate-green focus:border-transparent transition-all"
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <div className="flex justify-between items-center">
                                        <label className="text-sm font-semibold text-foreground/80" htmlFor="password">Password</label>
                                        <Link href="/forgot-password" className="text-xs text-corporate-green hover:underline">
                                            Forgot password?
                                        </Link>
                                    </div>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-muted-foreground">
                                            <Lock className="h-5 w-5" />
                                        </div>
                                        <input
                                            id="password"
                                            type="password"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            placeholder="••••••••"
                                            className="w-full pl-10 pr-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-corporate-green focus:border-transparent transition-all"
                                            required
                                        />
                                    </div>
                                </div>
                            </div>

                            {error && (
                                <div className="p-3 rounded-lg bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 text-sm font-semibold">
                                    {error}
                                </div>
                            )}

                            {message && (
                                <div className="p-3 rounded-lg bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-300 text-sm font-semibold">
                                    {message}
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-3.5 px-4 bg-corporate-green hover:bg-corporate-green-hover text-white rounded-xl font-semibold shadow-md transition-all flex items-center justify-center gap-2 group disabled:opacity-70"
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                        Signing in...
                                    </>
                                ) : (
                                    <>
                                        Sign In
                                        <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                                    </>
                                )}
                            </button>
                        </form>
                    </Reveal>

                    <Reveal delay={0.2}>
                        <div className="mt-8 pt-8 border-t border-border/40 text-center">
                            <p className="text-sm text-muted-foreground">
                                Don&apos;t have an account?{" "}
                                <Link href="/signup" className="text-corporate-green font-semibold hover:underline">Create an account</Link>
                            </p>
                        </div>
                    </Reveal>
                </div>
            </div>

            <div className="hidden lg:flex lg:w-1/2 relative bg-zinc-900 border-l border-border/40 overflow-hidden items-center justify-center">
                <div className="absolute inset-0 bg-gradient-to-tr from-corporate-green/20 to-transparent mix-blend-overlay"></div>
                <div className="absolute inset-0 pattern-grid-lg opacity-10"></div>
                <img
                    src="https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&q=80&w=1000"
                    alt="Strategic Analysis"
                    className="absolute inset-0 w-full h-full object-cover opacity-60 mix-blend-luminosity hover:mix-blend-normal transition-all duration-1000"
                />
                <div className="relative z-10 max-w-lg p-12 text-center text-white backdrop-blur-sm bg-black/30 rounded-3xl border border-white/10 m-8">
                    <User className="w-12 h-12 mx-auto mb-6 text-corporate-green" />
                    <h2 className="text-3xl font-bold mb-4">Empower Your Growth</h2>
                    <p className="text-white/80 leading-relaxed">
                        Access strategic blueprints, order professional consulting packages, and track your global deployment progress all in one unified portal.
                    </p>
                </div>
            </div>
        </main>
    );
}
