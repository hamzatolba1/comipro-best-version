"use client";

import React, { createContext, useContext, useEffect, useSyncExternalStore } from "react";
import { dictionaries, type Dictionary, type Language } from "./dictionaries";
import { DEFAULT_LANGUAGE, isLanguage, LANGUAGE_COOKIE, languageDirection } from "./locale";

type LanguageContextType = {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: Dictionary;
};

const LanguageContext = createContext<LanguageContextType>({
  language: DEFAULT_LANGUAGE,
  setLanguage: () => {},
  t: dictionaries[DEFAULT_LANGUAGE],
});

function applyLanguage(language: Language) {
  document.documentElement.lang = language;
  document.documentElement.dir = languageDirection(language);
}

function getStoredLanguage(fallback: Language): Language {
  const cookieValue = document.cookie
    .split(";")
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(`${LANGUAGE_COOKIE}=`))
    ?.slice(LANGUAGE_COOKIE.length + 1);
  if (isLanguage(cookieValue)) return cookieValue;
  return fallback;
}

function subscribeLanguage(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener("comipro-language", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("comipro-language", listener);
  };
}

export function LanguageProvider({
  children,
  initialLanguage = DEFAULT_LANGUAGE,
}: {
  children: React.ReactNode;
  initialLanguage?: Language;
}) {
  const language = useSyncExternalStore(
    subscribeLanguage,
    () => getStoredLanguage(initialLanguage),
    () => initialLanguage,
  );

  const setLanguage = (nextLanguage: Language) => {
    try {
      localStorage.setItem(LANGUAGE_COOKIE, nextLanguage);
    } catch {
      // The cookie still provides persistence when local storage is unavailable.
    }
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${LANGUAGE_COOKIE}=${nextLanguage}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
    applyLanguage(nextLanguage);
    window.dispatchEvent(new Event("comipro-language"));
  };

  useEffect(() => {
    applyLanguage(language);
    const hasLocaleCookie = document.cookie
      .split(";")
      .some((cookie) => cookie.trim().startsWith(`${LANGUAGE_COOKIE}=`));
    if (hasLocaleCookie) return;

    try {
      const legacyLanguage = localStorage.getItem(LANGUAGE_COOKIE);
      if (!isLanguage(legacyLanguage)) return;
      const secure = window.location.protocol === "https:" ? "; Secure" : "";
      document.cookie = `${LANGUAGE_COOKIE}=${legacyLanguage}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
      window.dispatchEvent(new Event("comipro-language"));
    } catch {
      // The French default remains available when browser storage is disabled.
    }
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t: dictionaries[language] }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
