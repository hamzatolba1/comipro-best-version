"use client";
import React from "react";
import Link from "next/link";
import { Send, CheckCircle2, LoaderCircle } from "lucide-react";
import { PhoneField, recruitmentRequest } from "./shared";
import {
  applicationSchema,
  applicationCategories,
  categoryLabels,
  applicationConsent,
} from "@/lib/recruitment/applications";

const messages: Record<string, string> = {
  invalid: "Vérifiez les champs indiqués et votre numéro de téléphone.",
  setup:
    "Les candidatures sont momentanément indisponibles. Vos informations restent dans ce formulaire. Réessayez plus tard ou contactez-nous.",
  limit: "Trop de tentatives. Patientez une minute avant de réessayer.",
  conflict:
    "Cette demande a déjà été envoyée avec d’autres informations. Rechargez la page pour une nouvelle candidature.",
  failed:
    "L’envoi n’a pas abouti. Vos informations sont conservées ; vous pouvez réessayer.",
};
export function ApplicationForm() {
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
          Votre candidature a bien été enregistrée.
        </h2>
        <p className="leading-relaxed text-muted-foreground">
          L’équipe COMIPRO examinera votre demande et vous contactera si votre
          profil correspond à une opportunité. Aucune acceptation automatique
          n’est effectuée.
        </p>
        <p className="break-all text-sm">
          Référence : <strong>{reference}</strong>
        </p>
        <Link href="/services" className="r-secondary">
          Découvrir nos services
        </Link>
      </section>
    );
  const invalid = (name: string) => fields.includes(name);
  return (
    <form
      onSubmit={submit}
      className="space-y-6"
      aria-label="Candidature COMIPRO"
      aria-busy={busy}
    >
      <div>
        <h2 className="text-xl font-bold">Votre candidature</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Les champs marqués d’un astérisque sont obligatoires.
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
              Champs à vérifier :{" "}
              {fields
                .map(
                  (v) =>
                    ({
                      full_name: "nom complet",
                      phone: "téléphone",
                      email: "e-mail",
                      city: "ville",
                      category: "domaine",
                      consent: "consentement",
                      experience: "expérience",
                      motivation: "motivation",
                    })[v] ?? v,
                )
                .join(", ")}
            </p>
          )}
        </div>
      )}
      <fieldset disabled={busy} className="grid gap-5 disabled:opacity-70">
        <label className="grid gap-2 text-sm font-semibold">
          Nom complet *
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
          <PhoneField value={phone} onChange={setPhone} label="Téléphone *" />
          <label className="grid gap-2 text-sm font-semibold">
            Ville / localisation *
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
          Adresse e-mail (facultative)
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
          Domaine de candidature *
          <select
            className="r-input"
            name="category"
            required
            defaultValue=""
            aria-invalid={invalid("category")}
          >
            <option value="" disabled>
              Choisir un domaine
            </option>
            {applicationCategories.map((v) => (
              <option key={v} value={v}>
                {categoryLabels[v]}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-2 text-sm font-semibold">
          Expérience professionnelle (facultative)
          <textarea
            name="experience"
            className="r-input min-h-28"
            maxLength={4000}
            rows={4}
            aria-invalid={invalid("experience")}
          />
        </label>
        <label className="grid gap-2 text-sm font-semibold">
          Motivation / informations complémentaires (facultatives)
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
            {applicationConsent}{" "}
            <Link href="/recrutement/confidentialite" className="underline">
              Confidentialité des candidatures.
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
          {busy ? "Envoi en cours…" : "Envoyer ma candidature"}
        </button>
      </fieldset>
    </form>
  );
}
