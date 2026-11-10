"use client";

import Link from "next/link";
import { useLanguage } from "@/i18n/language-context";
import { publicText } from "@/i18n/public";

export default function NotFound() {
  const { language } = useLanguage();
  const t = publicText[language].notFound;
  return (
    <main lang={language} dir={language === "ar" ? "rtl" : "ltr"} className="grid min-h-screen place-items-center bg-[#0f1116] px-5 text-center text-white">
      <div>
        <p className="text-xs font-black uppercase tracking-[0.28em] text-corporate-green">404</p>
        <h1 className="mt-5 text-6xl font-black leading-none sm:text-8xl">{t.title}</h1>
        <p className="mx-auto mt-6 max-w-xl leading-7 text-white/58">{t.description}</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/services" className="inline-flex h-12 items-center justify-center rounded-full bg-corporate-green px-6 text-sm font-black text-white">{t.explore}</Link>
          <Link href="/" className="inline-flex h-12 items-center justify-center rounded-full border border-white/10 px-6 text-sm font-black text-white">{t.home}</Link>
        </div>
      </div>
    </main>
  );
}
