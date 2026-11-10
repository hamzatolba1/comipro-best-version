import { adminDashboardText } from "./admin-dashboard.ts";
import { adminShellText } from "./admin-shell.ts";
import { adminPageText } from "./admin-pages.ts";
import { adminPasswordText } from "./admin-password.ts";
import { authText } from "./auth.ts";
import { dashboardText } from "./dashboard.ts";
import { dashboardPageText } from "./dashboard-pages.ts";
import { dictionaries } from "./dictionaries.ts";
import { marketplaceText } from "./marketplace.ts";
import { operationsText } from "./operations.ts";
import { portalText } from "./portal.ts";
import { publicText } from "./public.ts";
import { candidateAdminCopy } from "../lib/recruitment/candidate-admin-copy.ts";
import { careerCopy } from "../lib/recruitment/career-copy.ts";
import { recruitmentText } from "../lib/recruitment/content.ts";
import { membershipText } from "../lib/recruitment/membership.ts";
import type { Language } from "./dictionaries.ts";
import { interpolateMessage } from "./locale.ts";

export const localeCatalog = {
  fr: {
    common: dictionaries.fr,
    auth: authText.fr,
    dashboard: dashboardText.fr,
    dashboardPages: dashboardPageText.fr,
    marketplace: marketplaceText.fr,
    operations: operationsText.fr,
    portal: portalText.fr,
    public: publicText.fr,
    admin: adminDashboardText.fr,
    adminShell: adminShellText.fr,
    adminPages: adminPageText.fr,
    passwordAdmin: adminPasswordText.fr,
    recruitment: recruitmentText.fr,
    members: membershipText.fr,
    careers: careerCopy.fr,
    candidateAdmin: candidateAdminCopy.fr,
  },
  en: {
    common: dictionaries.en,
    auth: authText.en,
    dashboard: dashboardText.en,
    dashboardPages: dashboardPageText.en,
    marketplace: marketplaceText.en,
    operations: operationsText.en,
    portal: portalText.en,
    public: publicText.en,
    admin: adminDashboardText.en,
    adminShell: adminShellText.en,
    adminPages: adminPageText.en,
    passwordAdmin: adminPasswordText.en,
    recruitment: recruitmentText.en,
    members: membershipText.en,
    careers: careerCopy.en,
    candidateAdmin: candidateAdminCopy.en,
  },
  ar: {
    common: dictionaries.ar,
    auth: authText.ar,
    dashboard: dashboardText.ar,
    dashboardPages: dashboardPageText.ar,
    marketplace: marketplaceText.ar,
    operations: operationsText.ar,
    portal: portalText.ar,
    public: publicText.ar,
    admin: adminDashboardText.ar,
    adminShell: adminShellText.ar,
    adminPages: adminPageText.ar,
    passwordAdmin: adminPasswordText.ar,
    recruitment: recruitmentText.ar,
    members: membershipText.ar,
    careers: careerCopy.ar,
    candidateAdmin: candidateAdminCopy.ar,
  },
} as const;

export type TranslationNamespace = keyof (typeof localeCatalog)["fr"];
export type LocaleCatalog = typeof localeCatalog;

const warnedMissingKeys = new Set<string>();

function readPath(source: unknown, path: string) {
  return path.split(".").reduce<unknown>((current, part) => {
    if (current && typeof current === "object") return (current as Record<string, unknown>)[part];
    return undefined;
  }, source);
}

export function translate(
  language: Language,
  namespace: TranslationNamespace,
  key: string,
  values?: Record<string, string | number>,
) {
  const localized = readPath(localeCatalog[language][namespace], key);
  const frenchFallback = readPath(localeCatalog.fr[namespace], key);
  const template = typeof localized === "string" ? localized : typeof frenchFallback === "string" ? frenchFallback : null;
  if (template === null) {
    const missingKey = `${namespace}.${key}`;
    if (process.env.NODE_ENV !== "production" && !warnedMissingKeys.has(missingKey)) {
      warnedMissingKeys.add(missingKey);
      console.warn(`[i18n] Missing translation: ${missingKey}`);
    }
    return language === "fr" ? "Texte indisponible" : "Texte indisponible";
  }
  return values ? interpolateMessage(language, template, values) : template;
}

export function translationLeaves(value: unknown, prefix = ""): string[] {
  if (typeof value === "string" || typeof value === "function") return [prefix];
  if (Array.isArray(value)) return value.flatMap((entry, index) => translationLeaves(entry, `${prefix}[${index}]`));
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, entry]) => translationLeaves(entry, prefix ? `${prefix}.${key}` : key));
  }
  return [];
}
