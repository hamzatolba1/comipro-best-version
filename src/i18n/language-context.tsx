"use client";

import React, {
  createContext,
  useContext,
  useSyncExternalStore,
  useEffect,
} from "react";
import { dictionaries, Language, Dictionary } from "./dictionaries";
import {useHydrated} from "@/lib/use-hydrated";

type LanguageContextType = {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: Dictionary;
};

const LanguageContext = createContext<LanguageContextType>({
  language: "en",
  setLanguage: () => {},
  t: dictionaries["en"],
});

function applyLang(lang: Language) {
  if (lang === "ar") {
    document.documentElement.dir = "rtl";
    document.documentElement.lang = "ar";
  } else if (lang === "fr") {
    document.documentElement.dir = "ltr";
    document.documentElement.lang = "fr";
  } else {
    document.documentElement.dir = "ltr";
    document.documentElement.lang = "en";
  }
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const language = useSyncExternalStore(
    subscribeLanguage,
    getStoredLanguage,
    () => "en" as Language,
  );

  const handleSetLanguage = (lang: Language) => {
    fallbackLanguage = lang;
    try {
      localStorage.setItem("comipro-lang", lang);
    } catch {
      /* Retain the session preference when persistent storage is unavailable. */
    }
    window.dispatchEvent(new Event("comipro-language"));
    applyLang(lang);
  };

  useEffect(() => {
    applyLang(language);
  }, [language]);

  const value = {
    language,
    setLanguage: handleSetLanguage,
    t: dictionaries[language],
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

let fallbackLanguage: Language = "en";
function getStoredLanguage(): Language {
  try {
    const saved = localStorage.getItem("comipro-lang");
    return saved === "fr" || saved === "ar" || saved === "en"
      ? saved
      : fallbackLanguage;
  } catch {
    return fallbackLanguage;
  }
}
function subscribeLanguage(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener("comipro-language", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("comipro-language", listener);
  };
}

export function useLanguage() {
  const context=useContext(LanguageContext);
  const hydrated=useHydrated();
  // Streamed boundaries must hydrate with the same locale used for their server HTML.
  return hydrated ? context : {...context,language:"en" as Language,t:dictionaries.en};
}
