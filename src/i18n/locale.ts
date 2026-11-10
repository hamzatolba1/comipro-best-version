import type { Language } from "./dictionaries.ts";

export const DEFAULT_LANGUAGE: Language = "fr";
export const LANGUAGE_COOKIE = "comipro-lang";

export function isLanguage(value: unknown): value is Language {
  return value === "fr" || value === "en" || value === "ar";
}

export function languageDirection(language: Language): "ltr" | "rtl" {
  return language === "ar" ? "rtl" : "ltr";
}

export function languageFromCookie(value: string | undefined): Language {
  return isLanguage(value) ? value : DEFAULT_LANGUAGE;
}

export function formatLocaleNumber(language: Language, value: number, options?: Intl.NumberFormatOptions) {
  return new Intl.NumberFormat(language, options).format(value);
}

export function formatLocaleDate(language: Language, value: Date | string | number, options?: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(language, { timeZone: "Africa/Casablanca", ...options }).format(value instanceof Date ? value : new Date(value));
}

export function formatLocaleCurrency(language: Language, value: number, currency: string) {
  return formatLocaleNumber(language, value, { style: "currency", currency });
}

export function interpolateMessage(language: Language, template: string, values: Record<string, string | number> = {}) {
  return template.replace(/\{([a-zA-Z][\w]*)\}/g, (match, key: string) => {
    const value = values[key];
    return value === undefined ? match : typeof value === "number" ? formatLocaleNumber(language, value) : value;
  });
}

export function pluralMessage(
  language: Language,
  count: number,
  forms: Partial<Record<Intl.LDMLPluralRule, string>>,
  values: Record<string, string | number> = {},
) {
  const category = new Intl.PluralRules(language).select(count);
  const template = forms[category] ?? forms.other ?? forms.one ?? "Texte indisponible";
  return interpolateMessage(language, template.replaceAll("#", formatLocaleNumber(language, count)), { ...values, count });
}
