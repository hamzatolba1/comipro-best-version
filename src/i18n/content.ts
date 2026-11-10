import type { Language } from "./dictionaries.ts";

export type LocalizedContent = Partial<Record<Language, string>>;

export type ResolvedContent = {
  text: string;
  requestedLanguage: Language;
  sourceLanguage: Language | null;
  isFallback: boolean;
};

export function resolveLocalizedContent(
  content: string | LocalizedContent | null | undefined,
  language: Language,
): ResolvedContent {
  if (typeof content === "string") {
    return { text: content, requestedLanguage: language, sourceLanguage: null, isFallback: false };
  }

  const exact = content?.[language]?.trim();
  if (exact) return { text: exact, requestedLanguage: language, sourceLanguage: language, isFallback: false };

  const french = content?.fr?.trim();
  if (french) return { text: french, requestedLanguage: language, sourceLanguage: "fr", isFallback: language !== "fr" };

  for (const sourceLanguage of ["en", "ar"] as const) {
    const text = content?.[sourceLanguage]?.trim();
    if (text) return { text, requestedLanguage: language, sourceLanguage, isFallback: true };
  }

  return { text: "", requestedLanguage: language, sourceLanguage: null, isFallback: false };
}
