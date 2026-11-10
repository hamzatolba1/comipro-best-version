"use client";

import { Button } from "@/components/ui/button";
import { createClient, isAuthConfigured } from "@/lib/supabase/client";
import { authFailure, authErrors } from "@/lib/auth/public-config";
import { authText } from "@/i18n/auth";
import { useLanguage } from "@/i18n/language-context";
import { isSafeRelativePath } from "@/lib/validation/shared";
import { ArrowRight, Loader2, Lock, Mail, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import React from "react";
import { BrandLogo } from "@/components/brand-logo";
import { isRecruitmentStaff, type UserRole } from "@/lib/auth/roles";

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = React.useMemo(() => createClient(), []);
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [resetting, setResetting] = React.useState(false);
  const { language } = useLanguage();
  const copy = authText[language].adminLogin;

  const nextPath = isSafeRelativePath(searchParams.get("next"), "/admin");

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setNotice("");
    if (loading) return;
    if (!isAuthConfigured()) {
      setError(authErrors[language].configuration);
      return;
    }
    setLoading(true);
    try {
      const { data, error: signInError } =
        await supabase.auth.signInWithPassword({ email, password });

      if (signInError || !data.user) {
        setError(authErrors[language][authFailure(signInError)]);
        setLoading(false);
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role, blocked")
        .eq("id", data.user.id)
        .maybeSingle<{ role: UserRole; blocked: boolean }>();

      if (!isRecruitmentStaff(profile?.role) || profile?.blocked) {
        await supabase.auth.signOut();
        setError(copy.noAccess);
        setLoading(false);
        return;
      }

      router.push(profile?.role === "recruitment_manager" ? "/admin/recruitment" : nextPath);
      router.refresh();
    } catch (error) {
      setError(authErrors[language][authFailure(error, isAuthConfigured())]);
    } finally {
      setLoading(false);
    }
  };

  const sendResetLink = async () => {
    setError("");
    setNotice("");

    if (!email) {
      setError(copy.enterEmail);
      return;
    }

    setResetting(true);
    try {
      if (!isAuthConfigured()) {
        setError(authErrors[language].configuration);
        return;
      }
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email,
        {
          redirectTo: `${window.location.origin}/reset-password`,
        },
      );
      setResetting(false);

      if (resetError) {
        setError(
          resetError.message.toLowerCase().includes("rate limit")
            ? copy.rateLimit
            : authErrors[language][authFailure(resetError)],
        );
        return;
      }

      setNotice(
        copy.resetRequested,
      );
    } catch (error) {
      setError(authErrors[language][authFailure(error, isAuthConfigured())]);
    } finally {
      setResetting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#0f1116] pt-24 text-white">
      <section className="mx-auto grid min-h-[calc(100vh-6rem)] max-w-6xl items-center gap-10 px-4 py-10 lg:grid-cols-[0.95fr_1.05fr]">
        <div>
          <div className="mb-6">
            <BrandLogo onDark />
          </div>
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-4 py-2 text-xs font-black uppercase tracking-[0.18em] text-emerald-300">
            <ShieldCheck className="h-4 w-4" />
            {copy.secureAccess}
          </div>
          <h1 className="text-4xl font-black tracking-tight sm:text-5xl">
            {copy.headline}
          </h1>
          <p className="mt-5 max-w-xl text-sm leading-relaxed text-white/60">
            {copy.policy}
          </p>
          <Link
            href="/"
            className="mt-8 inline-flex text-sm font-bold text-emerald-300 hover:text-emerald-200"
          >
            {copy.backPublic}
          </Link>
        </div>

        <form
          onSubmit={submit}
          className="rounded-[2rem] border border-white/10 bg-white/[0.06] p-6 shadow-2xl shadow-black/30 backdrop-blur-xl sm:p-8"
        >
          <div className="mb-8">
            <h2 className="text-2xl font-black">{copy.title}</h2>
            <p className="mt-2 text-sm text-white/55">
              {copy.description}
            </p>
          </div>

          <div className="space-y-5">
            <label className="block space-y-2">
              <span className="text-sm font-bold text-white/80">{copy.email}</span>
              <span className="relative block">
                <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
                <input
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  type="email"
                  dir="ltr"
                  required
                  className="h-12 w-full rounded-2xl border border-white/10 bg-black/30 pl-11 pr-4 text-sm font-semibold outline-none transition focus:border-emerald-400/60"
                  placeholder={copy.emailPlaceholder}
                />
              </span>
            </label>

            <label className="block space-y-2">
              <span className="flex items-center justify-between gap-3">
                <span className="text-sm font-bold text-white/80">
                  {copy.password}
                </span>
                <button
                  type="button"
                  onClick={sendResetLink}
                  disabled={resetting}
                  className="text-xs font-black text-emerald-300 transition hover:text-emerald-200 disabled:opacity-60"
                >
                  {resetting ? copy.sending : copy.forgot}
                </button>
              </span>
              <span className="relative block">
                <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
                <input
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  type="password"
                  required
                  className="h-12 w-full rounded-2xl border border-white/10 bg-black/30 pl-11 pr-4 text-sm font-semibold outline-none transition focus:border-emerald-400/60"
                  placeholder={copy.password}
                />
              </span>
            </label>
          </div>

          {error ? (
            <div className="mt-5 rounded-2xl border border-red-400/20 bg-red-500/10 p-4 text-sm font-bold text-red-200">
              {error}
            </div>
          ) : null}
          {notice ? (
            <div className="mt-5 rounded-2xl border border-emerald-400/20 bg-emerald-500/10 p-4 text-sm font-bold text-emerald-200">
              {notice}
            </div>
          ) : null}

          <Button type="submit" disabled={loading} className="mt-6 w-full">
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowRight className="h-4 w-4" />
            )}
            {copy.enter}
          </Button>
        </form>
      </section>
    </main>
  );
}

export default function AdminLoginPage() {
  const { language } = useLanguage();
  return (
    <React.Suspense
      fallback={
        <main className="min-h-screen bg-[#0f1116] pt-24 text-white">
          <section className="mx-auto flex min-h-[calc(100vh-6rem)] max-w-6xl items-center justify-center px-4 py-10">
            <div className="rounded-[2rem] border border-white/10 bg-white/[0.06] p-8 text-sm font-black text-white/70 shadow-2xl shadow-black/30">
              {authText[language].adminLogin.loading}
            </div>
          </section>
        </main>
      }
    >
      <AdminLoginForm />
    </React.Suspense>
  );
}
