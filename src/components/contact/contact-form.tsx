"use client";

import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import React from "react";
import { useLanguage } from "@/i18n/language-context";
import { publicText } from "@/i18n/public";

const inquiryOptions = ["service_request", "support", "partnership", "billing", "general"] as const;

export function ContactForm() {
  const { language } = useLanguage();
  const t = publicText[language].contactForm;
  const [status, setStatus] = React.useState<"idle" | "loading" | "success">("idle");
  const [error, setError] = React.useState("");
  const submission = React.useRef<{ payload: string; key: string } | null>(null);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === "loading") return;
    setError("");
    setStatus("loading");

    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const payload = Object.fromEntries(form.entries());
    const serialized = JSON.stringify({ ...payload, consent: form.get("consent") === "on" });
    if (submission.current?.payload !== serialized) submission.current = { payload: serialized, key: crypto.randomUUID() };
    try {
    const response = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": submission.current.key },
      body: serialized,
      signal: AbortSignal.timeout(20000),
    });
    const body = await response.json();

    if (!response.ok) {
      setError(t.failed);
      setStatus("idle");
      return;
    }

    if (!body.ok || !body.reference) throw new Error("Unconfirmed submission");
    formElement.reset();
    setStatus("success");
    } catch {
      setError(t.retry);
      setStatus("idle");
    }
  };

  return (
    <form lang={language} dir={language === "ar" ? "rtl" : "ltr"} onSubmit={submit} className="rounded-[2rem] border border-border/60 bg-white p-6 text-start shadow-sm dark:bg-[#1D2027] sm:p-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-2">
          <span className="text-sm font-bold">{t.name}</span>
          <input name="name" minLength={2} maxLength={120} required className="h-12 w-full rounded-2xl border border-border bg-background px-4 outline-none focus:ring-2 focus:ring-corporate-green" />
        </label>
        <label className="space-y-2">
          <span className="text-sm font-bold">{t.email}</span>
          <input name="email" type="email" required className="h-12 w-full rounded-2xl border border-border bg-background px-4 outline-none focus:ring-2 focus:ring-corporate-green" />
        </label>
        <label className="space-y-2">
          <span className="text-sm font-bold">{t.phone}</span>
          <input name="phone" className="h-12 w-full rounded-2xl border border-border bg-background px-4 outline-none focus:ring-2 focus:ring-corporate-green" />
        </label>
        <label className="space-y-2">
          <span className="text-sm font-bold">{t.company}</span>
          <input name="company" className="h-12 w-full rounded-2xl border border-border bg-background px-4 outline-none focus:ring-2 focus:ring-corporate-green" />
        </label>
        <label className="space-y-2">
          <span className="text-sm font-bold">{t.country}</span>
          <select name="country" className="h-12 w-full rounded-2xl border border-border bg-background px-4 outline-none focus:ring-2 focus:ring-corporate-green">
            <option value="">{t.selectCountry}</option>
            {(["Morocco", "France", "Mauritania", "Other"] as const).map((country) => <option key={country} value={country}>{t.countryNames[country]}</option>)}
          </select>
        </label>
        <label className="space-y-2">
          <span className="text-sm font-bold">{t.inquiryType}</span>
          <select name="inquiryType" className="h-12 w-full rounded-2xl border border-border bg-background px-4 outline-none focus:ring-2 focus:ring-corporate-green">
            {inquiryOptions.map((option) => (
              <option key={option} value={option}>
                {t.options[option]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="mt-4 block space-y-2">
        <span className="text-sm font-bold">{t.subject}</span>
        <input name="subject" required className="h-12 w-full rounded-2xl border border-border bg-background px-4 outline-none focus:ring-2 focus:ring-corporate-green" />
      </label>

      <label className="mt-4 block space-y-2">
        <span className="text-sm font-bold">{t.message}</span>
        <textarea name="message" required minLength={10} rows={6} className="w-full resize-none rounded-2xl border border-border bg-background px-4 py-3 outline-none focus:ring-2 focus:ring-corporate-green" />
      </label>

      <label className="mt-4 flex items-start gap-3 text-sm text-muted-foreground">
        <input name="consent" type="checkbox" required className="mt-1 h-4 w-4 rounded border-border accent-corporate-green" />
        <span>{t.consent}</span>
      </label>

      {error ? <div role="alert" className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300">{error}</div> : null}
      {status === "success" ? (
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-200">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          {t.success}
        </div>
      ) : null}

      <button type="submit" disabled={status === "loading"} className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-corporate-green px-6 font-black text-white shadow-sm transition hover:bg-corporate-green-hover disabled:opacity-60 sm:w-auto">
        {status === "loading" ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
        {status === "loading" ? t.sending : t.send}
      </button>
    </form>
  );
}
