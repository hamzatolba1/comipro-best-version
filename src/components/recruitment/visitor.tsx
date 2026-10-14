"use client";
import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Check,
  CheckCircle2,
  Package,
  BriefcaseBusiness,
  Layers3,
  ShieldCheck,
} from "lucide-react";
import {
  interests,
  leadSchema,
  type RecruitmentSettings,
} from "@/lib/recruitment/domain";
import {
  RAlert,
  RButton,
  RField,
  PhoneField,
  recruitmentRequest,
  useRecruitmentLanguage,
} from "./shared";
import { RecruitmentVideo } from "./video";
export function RecruitmentIntro({
  settings,
}: {
  settings: RecruitmentSettings;
}) {
  const { language, t } = useRecruitmentLanguage();
  return (
    <section className="max-w-3xl space-y-6 py-8">
      <p className="text-sm font-semibold text-corporate-green">
        {t.independent}
      </p>
      <h1 className="text-4xl font-bold sm:text-5xl">
        {settings.platform_name}
      </h1>
      <h2 className="text-2xl font-semibold">{settings.headline[language]}</h2>
      <p className="text-lg leading-8 text-muted-foreground">
        {settings.description[language]}
      </p>
      <RAlert code={settings.published ? "unavailable" : "configure"} />
      <div className="flex flex-wrap gap-3">
        <Link className="r-button" href="/recruitment/register">
          {t.register}
        </Link>
        <Link className="r-secondary" href="/recruitment/login">
          {t.login}
        </Link>
      </div>
    </section>
  );
}
export function VisitorJourney({
  slug,
  settings,
}: {
  slug: string;
  settings: RecruitmentSettings;
}) {
  const { language, t } = useRecruitmentLanguage();
  const [step, setStep] = React.useState(0);
  const [choice, setChoice] = React.useState<(typeof interests)[number] | null>(
    null,
  );
  const [ready, setReady] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [phone, setPhone] = React.useState("+212");
  React.useEffect(() => {
    let active = true;
    recruitmentRequest("journey", "POST", { slug })
      .then((data) => {
        if (!active) return;
        setChoice(data.journey.interest);
        setStep(data.journey.submitted ? 3 : data.journey.interest ? 1 : 0);
        setReady(true);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [slug]);
  async function choose() {
    if (!choice) return;
    setBusy(true);
    setError("");
    try {
      const data = await recruitmentRequest("journey", "PATCH", {
        interest: choice,
      });
      setChoice(data.journey.interest);
      setStep(1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "failed");
    } finally {
      setBusy(false);
    }
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const values = Object.fromEntries(new FormData(e.currentTarget));
      const payload = leadSchema.parse({
        ...values,
        phone,
        consent: values.consent === "on",
        language,
      });
      await recruitmentRequest("journey", "PUT", payload);
      setStep(3);
    } catch (e) {
      setError(
        e instanceof Error && e.name !== "ZodError" ? e.message : "invalid",
      );
    } finally {
      setBusy(false);
    }
  }
  if (!ready)
    return (
      <div className="mx-auto max-w-2xl py-16">
        {error ? (
          <RAlert code={error} />
        ) : (
          <div role="status" className="animate-pulse space-y-5">
            <p>{t.loading}</p>
            <div className="h-12 rounded-md bg-muted" />
            <div className="h-64 rounded-md bg-muted" />
          </div>
        )}
      </div>
    );
  return (
    <div className="space-y-9">
      <ol className="flex flex-wrap gap-3 border-b border-border pb-6 text-sm">
        {[t.interest, t.video, t.contact, t.confirmation].map(
          (label, index) => (
            <li
              key={index}
              aria-current={step === index ? "step" : undefined}
              className={`flex items-center gap-2 ${step === index ? "font-bold text-corporate-green" : "text-muted-foreground"}`}
            >
              <span className="flex size-7 items-center justify-center rounded-full border border-current">
                {step > index ? <Check size={14} /> : index + 1}
              </span>
              {label}
            </li>
          ),
        )}
      </ol>
      {step === 0 && (
        <section className="space-y-8">
          <div className="r-hero relative overflow-hidden rounded-md bg-black text-white">
            <Image
              src={
                settings.image_url ||
                "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1600&q=85"
              }
              alt=""
              fill
              priority
              sizes="(max-width: 1280px) 100vw, 1216px"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-black/60" />
            <div className="relative max-w-2xl px-6 py-12 sm:px-10">
              <p className="mb-4 text-sm text-white/80">{t.independent}</p>
              <h1 className="mb-5 text-3xl font-bold leading-tight sm:text-5xl">
                {settings.platform_name}
              </h1>
              <h2 className="mb-4 text-xl font-semibold sm:text-2xl">
                {settings.headline[language]}
              </h2>
              <p className="leading-7 text-white/90">
                {settings.description[language]}
              </p>
            </div>
          </div>
          <fieldset className="space-y-5">
            <legend className="text-2xl font-semibold">
              {settings.question[language]}
            </legend>
            <div className="grid gap-3 md:grid-cols-3">
              {interests.map((interest, index) => {
                const Icon = [Package, BriefcaseBusiness, Layers3][index];
                return (
                  <label
                    key={interest}
                    className={`flex cursor-pointer items-center gap-4 rounded-md border p-5 ${choice === interest ? "border-corporate-green bg-corporate-green/10" : "border-border bg-card"}`}
                  >
                    <input
                      className="size-5 shrink-0 accent-corporate-green"
                      type="radio"
                      name="interest"
                      value={interest}
                      checked={choice === interest}
                      onChange={() => setChoice(interest)}
                    />
                    <Icon size={22} className="shrink-0 text-corporate-green" />
                    <span className="text-sm font-semibold">
                      {settings.options[interest][language]}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
          <RAlert code={error} />
          <RButton busy={busy} disabled={!choice} onClick={choose}>
            {t.continue}
          </RButton>
        </section>
      )}
      {step === 1 && (
        <section className="mx-auto max-w-3xl space-y-6">
          <h1 className="text-3xl font-bold">{t.video}</h1>
          <p className="text-muted-foreground">
            {choice && settings.options[choice][language]}
          </p>
          <RecruitmentVideo
            url={settings.video_url}
            threshold={settings.viewing_threshold}
            allowFallback={settings.allow_fallback}
            cta={settings.cta[language]}
            onContinue={() => setStep(2)}
          />
        </section>
      )}
      {step === 2 && (
        <section className="mx-auto max-w-2xl space-y-6">
          <h1 className="text-3xl font-bold">{t.contact}</h1>
          <p className="text-muted-foreground">
            {choice && settings.options[choice][language]}
          </p>
          <form onSubmit={submit} className="grid gap-5">
            <RField label={t.full_name}>
              <input
                name="full_name"
                className="r-input"
                required
                minLength={2}
                maxLength={120}
                autoComplete="name"
              />
            </RField>
            <div className="grid gap-5 sm:grid-cols-2">
              <PhoneField value={phone} onChange={setPhone} />
              <RField label={`${t.email} · ${t.optional}`}>
                <input
                  name="email"
                  className="r-input"
                  type="email"
                  maxLength={254}
                  autoComplete="email"
                />
              </RField>
              <RField label={t.city}>
                <input
                  name="city"
                  className="r-input"
                  required
                  minLength={2}
                  maxLength={100}
                  autoComplete="address-level2"
                />
              </RField>
              <RField label={t.country}>
                <input
                  name="country"
                  className="r-input"
                  required
                  minLength={2}
                  maxLength={100}
                  autoComplete="country-name"
                  list="recruitment-countries"
                />
                <datalist id="recruitment-countries">
                  {[
                    "Maroc",
                    "France",
                    "Mauritanie",
                    "Algérie",
                    "Tunisie",
                    "Belgique",
                    "Canada",
                  ].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </datalist>
              </RField>
            </div>
            <label className="flex items-start gap-3 rounded-md border border-border p-4">
              <input
                type="checkbox"
                name="consent"
                required
                className="mt-1 size-5 shrink-0 accent-corporate-green"
              />
              <span className="text-sm leading-7">
                {settings.consent[language]}{" "}
                <Link
                  href="/recruitment/privacy"
                  target="_blank"
                  className="underline"
                >
                  {t.privacyLink}
                </Link>
              </span>
            </label>
            <RAlert code={error} />
            <RButton busy={busy} type="submit">
              {t.send}
            </RButton>
            <button
              type="button"
              className="r-secondary justify-self-start"
              onClick={() => setStep(1)}
            >
              {t.back}
            </button>
          </form>
        </section>
      )}
      {step === 3 && (
        <section className="mx-auto max-w-2xl space-y-6 py-12 text-center">
          <CheckCircle2 size={64} className="mx-auto text-corporate-green" />
          <h1 className="text-3xl font-bold">{t.confirmation}</h1>
          <p className="text-lg leading-8 text-muted-foreground">
            {settings.thanks[language]}
          </p>
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <ShieldCheck size={18} />
            {t.privacy}
          </div>
        </section>
      )}
    </div>
  );
}
export function RecruitmentPrivacy({
  settings,
}: {
  settings: RecruitmentSettings;
}) {
  const { language, t } = useRecruitmentLanguage();
  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-3xl font-bold">{t.privacy}</h1>
      <p className="whitespace-pre-wrap leading-8 text-muted-foreground">
        {settings.privacy[language]}
      </p>
      {settings.privacy_contact && (
        <a className="underline" href={`mailto:${settings.privacy_contact}`}>
          {settings.privacy_contact}
        </a>
      )}
    </article>
  );
}
