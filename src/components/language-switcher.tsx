"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { useLanguage } from "@/i18n/language-context";
import { Language } from "@/i18n/dictionaries";

const LANGS: { key: Language; label: string; isRtl?: boolean }[] = [
    { key: "fr", label: "FR" },
    { key: "en", label: "EN" },
    { key: "ar", label: "عربي", isRtl: true },
];

const languageNames: Record<Language, { group: string; fr: string; en: string; ar: string }> = {
    fr: { group: "Langue", fr: "Français", en: "Anglais", ar: "Arabe" },
    en: { group: "Language", fr: "French", en: "English", ar: "Arabic" },
    ar: { group: "اللغة", fr: "الفرنسية", en: "الإنجليزية", ar: "العربية" },
};

export function LanguageSwitcher() {
    const { language, setLanguage } = useLanguage();

    const currentLangIndex = LANGS.findIndex(l => l.key === language);
    const nextLang = LANGS[(currentLangIndex + 1) % LANGS.length];
    const currentLang = LANGS[currentLangIndex] || LANGS[0];

    return (
        <div className="flex items-center">
            <div aria-label={languageNames[language].group} className="hidden sm:flex p-1 rounded-full bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/10 shadow-sm backdrop-blur-sm relative items-center h-10">
                {LANGS.map(({ key, label, isRtl }) => (
                    <button
                        key={key}
                        type="button"
                        lang={key}
                        aria-label={languageNames[language][key]}
                        aria-pressed={language === key}
                        onClick={() => setLanguage(key)}
                        className={`relative z-10 rounded-full px-3 h-full flex items-center justify-center text-[12px] font-semibold tracking-wider transition-colors duration-300 ${
                            language === key
                                ? "text-background"
                                : "text-foreground/60 hover:text-foreground"
                        } ${isRtl ? "font-arabic" : ""}`}
                    >
                        {label}
                        {language === key && (
                            <motion.div
                                layoutId="lang-indicator"
                                className="absolute inset-0 -z-10 rounded-full bg-foreground shadow-sm"
                                transition={{ type: "spring", bounce: 0.2, duration: 0.5 }}
                            />
                        )}
                    </button>
                ))}
            </div>
            
            <button
                onClick={() => setLanguage(nextLang.key)}
                className={`flex sm:hidden p-1 rounded-full bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/10 shadow-sm backdrop-blur-sm relative w-12 items-center justify-center h-10 text-[12px] font-semibold tracking-wider text-foreground hover:bg-black/10 dark:hover:bg-white/10 transition-colors ${currentLang.isRtl ? "font-arabic" : ""}`}
                aria-label={`${languageNames[language].group}: ${languageNames[language][language]}. ${languageNames[language][nextLang.key]}`}
                lang={currentLang.key}
            >
                {currentLang.label}
            </button>
        </div>
    );
}

