import assert from "node:assert/strict";
import test from "node:test";
import { localeCatalog, translate, translationLeaves } from "../src/i18n/catalog.ts";
import { resolveLocalizedContent } from "../src/i18n/content.ts";
import { DEFAULT_LANGUAGE, formatLocaleDate, formatLocaleNumber, interpolateMessage, languageDirection, languageFromCookie, pluralMessage } from "../src/i18n/locale.ts";

const locales = ["fr", "en", "ar"] as const;

test("central translation catalog has matching key paths across every namespace and locale", () => {
  const reference = translationLeaves(localeCatalog.fr).sort();
  for (const locale of locales) {
    assert.deepEqual(translationLeaves(localeCatalog[locale]).sort(), reference, `${locale} catalog key parity`);
  }
});

test("translation lookup falls back to French and missing keys never crash", () => {
  assert.equal(translate("en", "adminShell", "overview"), "Overview");
  assert.equal(translate("fr", "adminShell", "overview"), "Vue d’ensemble");
  assert.equal(translate("ar", "adminShell", "__missing_key__"), "Texte indisponible");
});

test("locale helpers provide cookie-safe defaults, RTL direction, and localized formatting", () => {
  assert.equal(DEFAULT_LANGUAGE, "fr");
  assert.equal(languageFromCookie("ar"), "ar");
  assert.equal(languageFromCookie("unknown"), "fr");
  assert.equal(languageDirection("ar"), "rtl");
  assert.equal(languageDirection("en"), "ltr");
  assert.match(formatLocaleNumber("fr", 1234.5), /1[\s\u202f]?234,5/);
  assert.equal(interpolateMessage("fr", "{count} éléments", { count: 2 }), "2 éléments");
  assert.equal(pluralMessage("en", 2, { one: "# item", other: "# items" }), "2 items");
  assert.match(formatLocaleDate("fr", "2026-01-01T12:00:00Z"), /2026/);
});

test("database content fallback is explicit and never auto-translates user-authored text", () => {
  assert.deepEqual(resolveLocalizedContent({ fr: "Service français", en: "English service" }, "ar"), {
    text: "Service français", requestedLanguage: "ar", sourceLanguage: "fr", isFallback: true,
  });
  assert.deepEqual(resolveLocalizedContent("Client message", "ar"), {
    text: "Client message", requestedLanguage: "ar", sourceLanguage: null, isFallback: false,
  });
});
