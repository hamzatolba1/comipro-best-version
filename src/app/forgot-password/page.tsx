"use client";

import { createClient } from "@/lib/supabase/client";
import { ArrowRight, Loader2, Mail } from "lucide-react";
import Link from "next/link";
import React from "react";

export default function ForgotPasswordPage() {
  const supabase = React.useMemo(() => createClient(), []);
  const [email, setEmail] = React.useState("");
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    setLoading(false);

    if (resetError) {
      setError(
        resetError.message.toLowerCase().includes("rate limit")
          ? "Email rate limit exceeded. Please wait a few minutes, then request one new reset link and use only the newest email."
          : resetError.message
      );
      return;
    }

    setNotice("Password reset email sent. Open the newest email link, then choose a new password.");
  };

  return (
    <main className="min-h-screen bg-background px-4 py-24 sm:px-6">
      <section className="mx-auto flex min-h-[calc(100vh-12rem)] max-w-md items-center justify-center">
        <form onSubmit={submit} className="w-full rounded-[2rem] border border-border/60 bg-white p-6 shadow-sm dark:bg-[#1D2027] sm:p-8">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-corporate-green/10 text-corporate-green">
              <Mail className="h-6 w-6" />
            </div>
            <h1 className="mt-5 text-3xl font-black tracking-tight">Forgot password</h1>
            <p className="mt-2 text-sm text-muted-foreground">Enter your email and use only the newest reset link you receive.</p>
          </div>

          <label className="mt-8 block space-y-2">
            <span className="text-sm font-bold">Email address</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              className="h-12 w-full rounded-2xl border border-border bg-background px-4 outline-none focus:ring-2 focus:ring-corporate-green"
              placeholder="you@company.com"
            />
          </label>

          {error ? <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300">{error}</div> : null}
          {notice ? <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-200">{notice}</div> : null}

          <button type="submit" disabled={loading} className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-corporate-green px-6 font-black text-white shadow-sm transition hover:bg-corporate-green-hover disabled:opacity-60">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
            Send reset link
          </button>

          <Link href="/login" className="mt-6 block text-center text-sm font-bold text-corporate-green hover:underline">
            Back to login
          </Link>
        </form>
      </section>
    </main>
  );
}
