"use client";

import { Reveal } from "@/components/reveal";
import { Globe, Lightbulb, TrendingUp, ShieldCheck } from "lucide-react";
import { useLanguage } from "@/i18n/language-context";

export function Expertise() {
    const { t } = useLanguage();

    return (
        <section id="expertise" className="py-24 md:py-32 bg-corporate-50 dark:bg-neutral-900/30">
            <div className="mx-auto max-w-7xl px-6">

                <div className="max-w-3xl mb-20">
                    <Reveal>
                        <h2 className="text-sm font-semibold text-corporate-green uppercase tracking-wider mb-3">{t.expertise.section_badge}</h2>
                        <h3 className="text-3xl md:text-5xl font-bold tracking-tight mb-6">{t.expertise.section_title}</h3>
                        <p className="text-lg text-foreground/70 leading-relaxed text-balance">
                            {t.expertise.section_desc}
                        </p>
                    </Reveal>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
                    <Reveal delay={0.1} className="h-full">
                        <div className="flex flex-col h-full group relative overflow-hidden rounded-[2rem] bg-card p-10 border border-border/50 shadow-sm transition-all hover:shadow-xl hover:-translate-y-1">
                            <div className="mb-8 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-corporate-green/10 text-corporate-green group-hover:scale-110 transition-transform duration-500">
                                <Lightbulb className="h-7 w-7" />
                            </div>
                            <h4 className="text-2xl font-bold mb-4">{t.expertise.strategic_title}</h4>
                            <p className="text-foreground/70 leading-relaxed flex-grow">
                                {t.expertise.strategic_desc}
                            </p>
                        </div>
                    </Reveal>

                    <Reveal delay={0.2} className="h-full">
                        <div className="flex flex-col h-full group relative overflow-hidden rounded-[2rem] bg-card p-10 border border-border/50 shadow-sm transition-all hover:shadow-xl hover:-translate-y-1">
                            <div className="mb-8 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-corporate-green/10 text-corporate-green group-hover:scale-110 transition-transform duration-500">
                                <ShieldCheck className="h-7 w-7" />
                            </div>
                            <h4 className="text-2xl font-bold mb-4">{t.expertise.brand_title}</h4>
                            <p className="text-foreground/70 leading-relaxed flex-grow">
                                {t.expertise.brand_desc}
                            </p>
                        </div>
                    </Reveal>

                    <Reveal delay={0.3} className="h-full">
                        <div className="flex flex-col h-full group relative overflow-hidden rounded-[2rem] bg-card p-10 border border-border/50 shadow-sm transition-all hover:shadow-xl hover:-translate-y-1">
                            <div className="mb-8 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-corporate-green/10 text-corporate-green group-hover:scale-110 transition-transform duration-500">
                                <Globe className="h-7 w-7" />
                            </div>
                            <h4 className="text-2xl font-bold mb-4">{t.expertise.global_title}</h4>
                            <p className="text-foreground/70 leading-relaxed flex-grow">
                                {t.expertise.global_desc}
                            </p>
                        </div>
                    </Reveal>

                    <Reveal delay={0.4} className="h-full">
                        <div className="flex flex-col h-full group relative overflow-hidden rounded-[2rem] bg-card p-10 border border-border/50 shadow-sm transition-all hover:shadow-xl hover:-translate-y-1">
                            <div className="mb-8 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-corporate-green/10 text-corporate-green group-hover:scale-110 transition-transform duration-500">
                                <TrendingUp className="h-7 w-7" />
                            </div>
                            <h4 className="text-2xl font-bold mb-4">{t.expertise.operations_title}</h4>
                            <p className="text-foreground/70 leading-relaxed flex-grow">
                                {t.expertise.operations_desc}
                            </p>
                        </div>
                    </Reveal>
                </div>

            </div>
        </section>
    );
}
