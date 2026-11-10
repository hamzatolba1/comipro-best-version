"use client";
import React from "react";
import Link from "next/link";
import { useLanguage } from "@/i18n/language-context";
import { recruitmentText } from "@/lib/recruitment/content";
import { workflowNames } from "@/lib/recruitment/membership";
import type {
  RecruitmentLanguage,
  RecruitmentSettings,
} from "@/lib/recruitment/domain";
import { ArrowRight, LoaderCircle, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useHydrated } from "@/lib/use-hydrated";
import { BrandLogo } from "@/components/brand-logo";
import {
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js/min";

export function useRecruitmentLanguage() {
  const context = useLanguage();
  const language: RecruitmentLanguage = context.language;
  return {
    language,
    setLanguage: context.setLanguage,
    t: recruitmentText[language],
  };
}
export async function recruitmentRequest(
  path: string,
  method = "GET",
  payload?: unknown,
) {
  const response = await fetch(`/api/recruitment/${path}`, {
    method,
    headers: payload ? { "Content-Type": "application/json" } : {},
    body: payload ? JSON.stringify(payload) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "failed");
  return data;
}
export function RecruitmentFrame({
  children,
}: {
  settings: RecruitmentSettings;
  children: React.ReactNode;
}) {
  const { language, setLanguage, t } = useRecruitmentLanguage();
  const { resolvedTheme, setTheme } = useTheme();
  const hydrated = useHydrated();
  const isDark = hydrated && resolvedTheme === "dark";
  const themeLabel =
    language === "ar"
      ? isDark
        ? "الوضع الفاتح"
        : "الوضع الداكن"
      : isDark
        ? "Mode clair"
        : "Mode sombre";
  return (
    <div
      className="recruitment min-h-screen bg-background text-foreground"
      dir={language === "ar" ? "rtl" : "ltr"}
      lang={language}
    >
      <a href="#recruitment-main" className="skip-link">
        {t.continue}
      </a>
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <Link href="/recruitment" className="flex min-w-0 items-center gap-3">
            <BrandLogo compact />
            <span className="text-base font-bold sm:text-lg">
              {workflowNames[language].members}
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <div
              className="flex rounded-md border border-border p-1"
              aria-label={t.language}
            >
              {(["en", "fr", "ar"] as const).map((lang) => (
                <button
                  key={lang}
                  onClick={() => setLanguage(lang)}
                  aria-pressed={lang === language}
                  className={`min-h-9 px-3 text-sm ${lang === language ? "rounded bg-muted font-bold" : "text-muted-foreground"}`}
                >
                  {{ en: "EN", fr: "FR", ar: "العربية" }[lang]}
                </button>
              ))}
            </div>
            <button
              className="r-icon"
              title={themeLabel}
              aria-label={themeLabel}
              onClick={() =>
                setTheme(resolvedTheme === "dark" ? "light" : "dark")
              }
            >
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <Link
              href="/recruitment/dashboard"
              className="hidden text-sm font-semibold sm:block"
            >
              {t.members}
            </Link>
          </div>
        </div>
      </header>
      <main
        id="recruitment-main"
        className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-12"
      >
        {children}
      </main>
      <footer className="border-t border-border px-4 py-6 text-sm text-muted-foreground">
        <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-4">
          <p>{t.independent}</p>
          <div className="flex flex-wrap gap-5">
            <Link href="/">COMIPRO</Link>
            <Link href="/recrutement">{workflowNames[language].careers}</Link>
            <Link href="/recruitment/privacy">{t.privacy}</Link>
            <Link href="/recruitment/login">{t.login}</Link>
            <Link href="/recruitment/register">{t.register}</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
export function RButton({
  children,
  busy,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { busy?: boolean }) {
  return (
    <button
      {...props}
      disabled={busy || props.disabled}
      className={`r-button ${props.className ?? ""}`}
    >
      {busy ? (
        <LoaderCircle size={18} className="animate-spin" />
      ) : (
        <ArrowRight size={18} />
      )}
      <span>{children}</span>
    </button>
  );
}
export function RAlert({
  code,
  success = false,
}: {
  code: string;
  success?: boolean;
}) {
  const { t } = useRecruitmentLanguage();
  if (!code) return null;
  return (
    <p
      role={success ? "status" : "alert"}
      className={`rounded-md border p-3 text-sm ${success ? "border-corporate-green/40 bg-corporate-green/10" : "border-red-500/30 bg-red-500/10"}`}
    >
      {t[code as keyof typeof t] ?? t.failed}
    </p>
  );
}
export function RField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="grid min-w-0 gap-2 text-sm font-semibold">
      <span>{label}</span>
      {children}
    </label>
  );
}
export function PhoneField({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  label?: string;
}) {
  const { t, language } = useRecruitmentLanguage();
  const [country, setCountry] = React.useState<CountryCode>(
    () => parsePhoneNumberFromString(value)?.country ?? "MA",
  );
  const [national, setNational] = React.useState(
    () =>
      parsePhoneNumberFromString(value)?.nationalNumber ??
      value.replace(/^\+212/, ""),
  );
  const hydrated = useHydrated();
  const countryNames = hydrated
    ? new Intl.DisplayNames([language], { type: "region" })
    : null;
  function updatePhone(number: string, region: CountryCode) {
    onChange(
      parsePhoneNumberFromString(number, region)?.number ??
        `+${getCountryCallingCode(region)}${number}`,
    );
  }
  return (
    <RField label={label ?? t.phone}>
      <div className="flex gap-2" dir="ltr">
        <select
          className="r-input !w-28 shrink-0"
          aria-label={t.country}
          title={countryNames?.of(country) ?? country}
          value={country}
          onChange={(e) => {
            const region = e.target.value as CountryCode;
            setCountry(region);
            updatePhone(national, region);
          }}
        >
          {getCountries().map((code) => (
            <option key={code} value={code}>
              {code === country
                ? `${code} +${getCountryCallingCode(code)}`
                : `${countryNames?.of(code) ?? code} +${getCountryCallingCode(code)}`}
            </option>
          ))}
        </select>
        <input
          className="r-input min-w-0"
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          value={national}
          placeholder="612345678"
          required
          pattern="[0-9]{4,14}"
          onChange={(e) => {
            const number = e.target.value.replace(/[\s()-]/g, "");
            setNational(number);
            updatePhone(number, country);
          }}
        />
      </div>
    </RField>
  );
}
