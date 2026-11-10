"use client";

import { offlineCategories, supportedCountries } from "@/lib/services/catalog";
import { ArrowRight, MapPin } from "lucide-react";
import Link from "next/link";
import { useLanguage } from "@/i18n/language-context";
import { publicText } from "@/i18n/public";
import { marketplaceText } from "@/i18n/marketplace";

export default function CountriesPage() {
    const { language } = useLanguage();
    const t = publicText[language];
    const market = marketplaceText[language];
    return (
        <main lang={language} dir={language === "ar" ? "rtl" : "ltr"} className="min-h-screen bg-background pt-24 pb-24">
            <section className="mx-auto max-w-7xl px-4 sm:px-6">
                <div className="rounded-[2rem] border border-border/60 bg-[#101318] p-8 text-white shadow-2xl sm:p-12">
                    <p className="text-sm font-bold uppercase tracking-wider text-emerald-300">{t.countries.eyebrow}</p>
                    <h1 className="mt-3 max-w-4xl text-4xl font-black tracking-tight sm:text-6xl">{t.countries.title}</h1>
                    <p className="mt-5 max-w-2xl text-white/65">{t.countries.description}</p>
                </div>

                <div className="mt-10 grid gap-5 md:grid-cols-3">
                    {supportedCountries.map((country) => (
                        <Link key={country} href={`/offline-services?country=${country}`} className="group rounded-[2rem] border border-border/60 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-xl dark:bg-[#1D2027]">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-corporate-green/10 text-corporate-green">
                                <MapPin className="h-6 w-6" />
                            </div>
                            <h2 className="mt-5 text-2xl font-black">{t.countryNames[country]}</h2>
                            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t.countries.cardDescription}</p>
                            <div className="mt-5 inline-flex items-center gap-2 text-sm font-black text-corporate-green">
                                {t.countries.viewServices} <ArrowRight className={`h-4 w-4 transition group-hover:translate-x-1 ${language === "ar" ? "rotate-180" : ""}`} />
                            </div>
                        </Link>
                    ))}
                </div>

                <div className="mt-12 rounded-[2rem] border border-border/60 bg-white p-6 shadow-sm dark:bg-[#1D2027]">
                    <h2 className="text-2xl font-black">{t.countries.categories}</h2>
                    <div className="mt-5 flex flex-wrap gap-3">
                        {offlineCategories.map((category) => (
                            <span key={category} className="rounded-full bg-muted px-4 py-2 text-sm font-bold">{marketplaceText[language].categories[category as keyof typeof marketplaceText.en.categories] ?? category}</span>
                        ))}
                    </div>
                </div>
            </section>
        </main>
    );
}
