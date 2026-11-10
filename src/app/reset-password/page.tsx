"use client";

import { Reveal } from "@/components/reveal";
import { createClient } from "@/lib/supabase/client";
import { ArrowRight, Loader2, Lock, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useState, useMemo, useRef } from "react";
import { useLanguage } from "@/i18n/language-context";
import { authText } from "@/i18n/auth";

function getInitialUrlError(language: "en" | "fr" | "ar") {
    if (typeof window === "undefined") return "";
    const params = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const error = params.get("error_description") || params.get("error") || hashParams.get("error_description") || hashParams.get("error") || "";
    return error ? authText[language].resetExpired : "";
}

export default function ResetPasswordPage() {
    const router = useRouter();
    const supabase = useMemo(() => createClient(), []);
    const { language } = useLanguage();
    const t = authText[language];
    const recoveryExchange = useRef<Promise<{ error: { message: string } | null }> | null>(null);
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [email, setEmail] = useState("");
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [loading, setLoading] = useState(false);
    const [resending, setResending] = useState(false);
    const [checkingSession, setCheckingSession] = useState(true);
    const [hasRecoverySession, setHasRecoverySession] = useState(false);

    useEffect(() => {
        let active = true;

        async function prepareRecoverySession() {
          try {
            const urlError = getInitialUrlError(language);
            if (urlError && active) setError(urlError);
            const params = new URLSearchParams(window.location.search);
            const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
            const code = params.get("code");
            const accessToken = hashParams.get("access_token");
            const refreshToken = hashParams.get("refresh_token");

            if (code) {
                recoveryExchange.current ??= supabase.auth.exchangeCodeForSession(code);
                const { error: exchangeError } = await recoveryExchange.current;
                if (exchangeError && active) {
                    setError(t.resetInvalid);
                }
            } else if (accessToken && refreshToken) {
                recoveryExchange.current ??= supabase.auth.setSession({
                    access_token: accessToken,
                    refresh_token: refreshToken,
                });
                const { error: sessionError } = await recoveryExchange.current;
                if (sessionError && active) {
                    setError(t.resetInvalid);
                }
            }

            const { data } = await supabase.auth.getSession();
            if (active) {
                setHasRecoverySession(Boolean(data.session));
                if (data.session && (code || accessToken)) {
                    const url = new URL(window.location.href);
                    url.searchParams.delete("code");
                    url.hash = "";
                    window.history.replaceState(window.history.state, "", url.pathname + url.search);
                }
            }
          } catch {
            if (active) setError(t.resetConnection);
          } finally {
            if (active) setCheckingSession(false);
          }
        }

        prepareRecoverySession();

        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((event, session) => {
            if (!active) return;
            if (event === "SIGNED_OUT") setHasRecoverySession(false);
            if (event === "PASSWORD_RECOVERY" || session) {
                setHasRecoverySession(Boolean(session));
                setError("");
            }
        });

        return () => {
            active = false;
            subscription.unsubscribe();
        };
    }, [supabase, language, t.resetConnection, t.resetInvalid]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        if (password.length < 6) {
            setError(t.passwordShort);
            return;
        }

        if (password !== confirmPassword) {
            setError(t.passwordMismatch);
            return;
        }

        if (loading || checkingSession) return;
        setLoading(true);
        try {
        const { data: sessionData } = await supabase.auth.getSession();
        if (!sessionData.session) {
            setError(t.sessionMissing);
            return;
        }

        const { error: updateError } = await supabase.auth.updateUser({ password });

        if (updateError) {
            setError(t.updateFailed);
            setLoading(false);
            return;
        }

        await supabase.auth.signOut();
        router.push("/login?message=password-updated");
        } catch {
            setError(t.connectionFailed);
        } finally {
            setLoading(false);
        }
    };

    const handleSendNewLink = async () => {
        setError("");
        setNotice("");

        if (!email) {
            setError(t.enterEmail);
            return;
        }

        setResending(true);
        try {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: `${window.location.origin}/reset-password`,
        });
        setResending(false);

        if (resetError) {
            setError(
                resetError.message.toLowerCase().includes("rate limit")
                    ? t.rateLimit
                    : t.resetFailed
            );
            return;
        }

        setNotice(t.resetSent);
        } catch {
            setError(t.connectionFailed);
        } finally {
            setResending(false);
        }
    };

    return (
        <main lang={language} dir={language === "ar" ? "rtl" : "ltr"} className="min-h-screen bg-background px-4 py-20 sm:px-6">
            <div className="mx-auto flex min-h-[calc(100vh-10rem)] max-w-md items-center justify-center">
                <Reveal className="w-full">
                    <div className="rounded-3xl border border-border/40 bg-white p-6 shadow-sm dark:bg-[#1D2027] sm:p-8">
                        <div className="mb-8 text-center">
                            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-corporate-green/10 text-corporate-green">
                                <Lock className="h-6 w-6" />
                            </div>
                            <h1 className="text-3xl font-bold tracking-tight">{t.resetTitle}</h1>
                            <p className="mt-2 text-sm text-muted-foreground">{t.resetDescription}</p>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-5">
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-foreground/80" htmlFor="password">{t.newPassword}</label>
                                <input
                                    id="password"
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full rounded-xl border border-border bg-background px-4 py-3 transition-all focus:border-transparent focus:outline-none focus:ring-2 focus:ring-corporate-green"
                                    required
                                    minLength={6}
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-foreground/80" htmlFor="confirmPassword">{t.confirmPassword}</label>
                                <input
                                    id="confirmPassword"
                                    type="password"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    className="w-full rounded-xl border border-border bg-background px-4 py-3 transition-all focus:border-transparent focus:outline-none focus:ring-2 focus:ring-corporate-green"
                                    required
                                    minLength={6}
                                />
                            </div>

                            {error && (
                                <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-600 dark:bg-red-500/10 dark:text-red-400">
                                    {error}
                                </div>
                            )}

                            {notice && (
                                <div className="rounded-lg bg-green-50 p-3 text-sm font-semibold text-green-700 dark:bg-green-500/10 dark:text-green-300">
                                    {notice}
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={loading || checkingSession || !hasRecoverySession}
                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-corporate-green px-4 py-3.5 font-semibold text-white shadow-md transition-all hover:bg-corporate-green-hover disabled:opacity-70"
                            >
                                {loading || checkingSession ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                                {checkingSession ? t.preparing : t.updatePassword}
                            </button>
                        </form>

                        {!checkingSession && !hasRecoverySession && (
                            <div className="mt-6 rounded-2xl border border-border/60 bg-background/70 p-4">
                                <p className="text-sm font-bold">{t.freshLink}</p>
                                <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                                    <div className="relative min-w-0 flex-1">
                                        <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                        <input
                                            type="email"
                                            value={email}
                                            onChange={(event) => setEmail(event.target.value)}
                                            placeholder={t.emailPlaceholder}
                                            className="h-11 w-full rounded-xl border border-border bg-background ps-9 pe-3 text-sm font-semibold outline-none focus:ring-2 focus:ring-corporate-green"
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleSendNewLink}
                                        disabled={resending}
                                        className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-bold transition hover:bg-muted disabled:opacity-60"
                                    >
                                        {resending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                                        {t.sendLink}
                                    </button>
                                </div>
                            </div>
                        )}

                        <div className="mt-6 text-center">
                            <Link href="/login" className="text-sm font-semibold text-corporate-green hover:underline">
                                {t.backLogin}
                            </Link>
                        </div>
                    </div>
                </Reveal>
            </div>
        </main>
    );
}
