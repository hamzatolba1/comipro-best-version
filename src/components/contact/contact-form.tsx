"use client";

import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import React from "react";

const inquiryOptions = [
  { value: "service_request", label: "Service request" },
  { value: "support", label: "Support" },
  { value: "partnership", label: "Partnership" },
  { value: "billing", label: "Billing" },
  { value: "general", label: "General question" },
];

export function ContactForm() {
  const [status, setStatus] = React.useState<"idle" | "loading" | "success">("idle");
  const [error, setError] = React.useState("");

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setStatus("loading");

    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());

    const response = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...payload,
        consent: form.get("consent") === "on",
      }),
    });
    const body = await response.json();

    if (!response.ok) {
      setError(body.error ?? "Could not send your message.");
      setStatus("idle");
      return;
    }

    event.currentTarget.reset();
    setStatus("success");
  };

  return (
    <form onSubmit={submit} className="rounded-[2rem] border border-border/60 bg-white p-6 shadow-sm dark:bg-[#1D2027] sm:p-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-2">
          <span className="text-sm font-bold">Name</span>
          <input name="name" required className="h-12 w-full rounded-2xl border border-border bg-background px-4 outline-none focus:ring-2 focus:ring-corporate-green" />
        </label>
        <label className="space-y-2">
          <span className="text-sm font-bold">Email</span>
          <input name="email" type="email" required className="h-12 w-full rounded-2xl border border-border bg-background px-4 outline-none focus:ring-2 focus:ring-corporate-green" />
        </label>
        <label className="space-y-2">
          <span className="text-sm font-bold">Phone</span>
          <input name="phone" className="h-12 w-full rounded-2xl border border-border bg-background px-4 outline-none focus:ring-2 focus:ring-corporate-green" />
        </label>
        <label className="space-y-2">
          <span className="text-sm font-bold">Company</span>
          <input name="company" className="h-12 w-full rounded-2xl border border-border bg-background px-4 outline-none focus:ring-2 focus:ring-corporate-green" />
        </label>
        <label className="space-y-2">
          <span className="text-sm font-bold">Country</span>
          <select name="country" className="h-12 w-full rounded-2xl border border-border bg-background px-4 outline-none focus:ring-2 focus:ring-corporate-green">
            <option value="">Select country</option>
            <option value="Morocco">Morocco</option>
            <option value="France">France</option>
            <option value="Mauritania">Mauritania</option>
            <option value="Other">Other</option>
          </select>
        </label>
        <label className="space-y-2">
          <span className="text-sm font-bold">Inquiry type</span>
          <select name="inquiryType" className="h-12 w-full rounded-2xl border border-border bg-background px-4 outline-none focus:ring-2 focus:ring-corporate-green">
            {inquiryOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="mt-4 block space-y-2">
        <span className="text-sm font-bold">Subject</span>
        <input name="subject" required className="h-12 w-full rounded-2xl border border-border bg-background px-4 outline-none focus:ring-2 focus:ring-corporate-green" />
      </label>

      <label className="mt-4 block space-y-2">
        <span className="text-sm font-bold">Message</span>
        <textarea name="message" required minLength={10} rows={6} className="w-full resize-none rounded-2xl border border-border bg-background px-4 py-3 outline-none focus:ring-2 focus:ring-corporate-green" />
      </label>

      <label className="mt-4 flex items-start gap-3 text-sm text-muted-foreground">
        <input name="consent" type="checkbox" required className="mt-1 h-4 w-4 rounded border-border accent-corporate-green" />
        <span>I agree that Comipro may use this information to respond to my inquiry. This form is not for sharing passwords or payment card details.</span>
      </label>

      {error ? <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300">{error}</div> : null}
      {status === "success" ? (
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-200">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          Message sent. The Comipro team can review it from the admin notification flow.
        </div>
      ) : null}

      <button type="submit" disabled={status === "loading"} className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-corporate-green px-6 font-black text-white shadow-sm transition hover:bg-corporate-green-hover disabled:opacity-60 sm:w-auto">
        {status === "loading" ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
        Send message
      </button>
    </form>
  );
}
