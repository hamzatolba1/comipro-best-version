"use client";
import React from "react";
import Link from "next/link";
import { Send, CheckCircle2, LoaderCircle } from "lucide-react";
import { PhoneField, recruitmentRequest, useRecruitmentLanguage } from "./shared";
import { careerCopy } from "@/lib/recruitment/career-copy";
import {
  applicationSchema,
  applicationCategories,
} from "@/lib/recruitment/applications";

export function ApplicationForm() {
  const { language } = useRecruitmentLanguage();
  const t = careerCopy[language];
  const messages: Record<string, string> = t.errors;
  const [phone, setPhone] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [fields, setFields] = React.useState<string[]>([]);
  const [reference, setReference] = React.useState("");
  const submission = React.useRef<string | null>(null);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setFields([]);
    const form = new FormData(event.currentTarget);
    submission.current ??= crypto.randomUUID();
    const payload = {
      submission_id: submission.current,
      full_name: String(form.get("full_name") ?? ""),
      phone,
      email: String(form.get("email") ?? ""),
      city: String(form.get("city") ?? ""),
      category: form.get("category"),
      experience: String(form.get("experience") ?? ""),
      motivation: String(form.get("motivation") ?? ""),
      consent: form.get("consent") === "on",
      language,
    };
    const parsed = applicationSchema.safeParse(payload);
    if (!parsed.success) {
      setFields(parsed.error.issues.map((issue) => String(issue.path[0])));
      setError("invalid");
      return;
    }
    setBusy(true);
    try {
      const result = await recruitmentRequest(
        "applications",
        "POST",
        parsed.data,
      );
      if (!result.ok || !result.reference) throw new Error("failed");
      setReference(result.reference);
    } catch (e) {
      setError(
        e instanceof Error && messages[e.message] ? e.message : "failed",
      );
    } finally {
      setBusy(false);
    }
  }
  if (reference)
    return (
      <section className="space-y-5 py-8" role="status" aria-live="polite">
        <CheckCircle2 className="text-corporate-green" size={40} />
        <h2 className="text-2xl font-bold">
          {t.success}
        </h2>
        <p className="leading-relaxed text-muted-foreground">
          {t.confirmation}
        </p>
        <p className="break-all text-sm">
          {t.reference} : <strong>{reference}</strong>
        </p>
        <Link href="/services" className="r-secondary">
          {t.services}
        </Link>
      </section>
    );
  const invalid = (name: string) => fields.includes(name);
  return (
    <form
      onSubmit={submit}
      className="space-y-6"
      aria-label={t.title}
      dir={language === "ar" ? "rtl" : "ltr"}
      lang={language}
      aria-busy={busy}
    >
      <div>
        <h2 className="text-xl font-bold">{t.form}</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {t.required}
        </p>
      </div>
      {error && (
        <div
          role="alert"
          className="rounded-md border border-red-500/30 bg-red-500/10 p-4 text-sm"
        >
          <p>{messages[error] ?? messages.failed}</p>
          {fields.length > 0 && (
            <p className="mt-2">
              {t.fields} :{" "}
              {fields
                .map(
                  (v) =>
                    ({
                      full_name: t.full_name,
                      phone: t.phone,
                      email: t.email,
                      city: t.city,
                      category: t.category,
                      consent: t.consentLabel,
                      experience: t.experience,
                      motivation: t.motivation,
                    })[v] ?? v,
                )
                .join(", ")}
            </p>
          )}
        </div>
      )}
      <fieldset disabled={busy} className="grid gap-5 disabled:opacity-70">
        <label className="grid gap-2 text-sm font-semibold">
          {t.full_name} *
          <input
            className="r-input"
            name="full_name"
            autoComplete="name"
            required
            minLength={2}
            maxLength={120}
            aria-invalid={invalid("full_name")}
          />
        </label>
        <div className="grid gap-5 sm:grid-cols-2">
          <PhoneField value={phone} onChange={setPhone} label={`${t.phone} *`} />
          <label className="grid gap-2 text-sm font-semibold">
            {t.city} *
            <input
              className="r-input"
              name="city"
              autoComplete="address-level2"
              required
              minLength={2}
              maxLength={100}
              aria-invalid={invalid("city")}
            />
          </label>
        </div>
        <label className="grid gap-2 text-sm font-semibold">
          {t.email}
          <input
            className="r-input"
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
            aria-invalid={invalid("email")}
          />
        </label>
        <label className="grid gap-2 text-sm font-semibold">
          {t.category} *
          <select
            className="r-input"
            name="category"
            required
            defaultValue=""
            aria-invalid={invalid("category")}
          >
            <option value="" disabled>
              {t.choose}
            </option>
            {applicationCategories.map((v) => (
              <option key={v} value={v}>
                {t.categories[v]}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-2 text-sm font-semibold">
          {t.experience}
          <textarea
            name="experience"
            className="r-input min-h-28"
            maxLength={4000}
            rows={4}
            aria-invalid={invalid("experience")}
          />
        </label>
        <label className="grid gap-2 text-sm font-semibold">
          {t.motivation}
          <textarea
            name="motivation"
            className="r-input min-h-28"
            maxLength={4000}
            rows={4}
            aria-invalid={invalid("motivation")}
          />
        </label>
        <label className="flex items-start gap-3 text-sm leading-relaxed">
          <input
            name="consent"
            type="checkbox"
            required
            className="mt-1 size-5 shrink-0 accent-corporate-green"
            aria-invalid={invalid("consent")}
          />
          <span>
            {t.consent}{" "}
            <Link href="/recrutement/confidentialite" className="underline">
              {t.privacy}.
            </Link>
          </span>
        </label>
        <button
          type="submit"
          disabled={busy}
          className="r-button justify-center"
        >
          {busy ? (
            <LoaderCircle size={18} className="animate-spin" />
          ) : (
            <Send size={18} />
          )}
          {busy ? t.sending : t.submit}
        </button>
      </fieldset>
    </form>
  );
}
