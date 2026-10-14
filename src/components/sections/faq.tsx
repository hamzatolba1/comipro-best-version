"use client";

import { useLanguage } from "@/i18n/language-context";
import { Reveal } from "@/components/reveal";
import { ChevronDown } from "lucide-react";

export function FAQ() {
    const { t } = useLanguage();

    return (
        <section id="faq" className="py-24 md:py-32 bg-background">
            <div className="mx-auto max-w-3xl px-6">
                <div className="mb-16 md:mb-20 text-center">
                    <Reveal>
                        <h2 className="text-sm font-semibold text-corporate-green uppercase tracking-wider mb-3">{t.faq.badge}</h2>
                        <h3 className="text-3xl md:text-5xl font-bold tracking-tight text-foreground mb-6">{t.faq.title}</h3>
                    </Reveal>
                </div>

                <div className="space-y-4">
                    {t.faq.items.map((item, i) => (
                        <Reveal key={i} delay={i * 0.1}>
                            <details className="group rounded-2xl bg-white dark:bg-[#1D2027] border border-border/50 shadow-sm [&_summary::-webkit-details-marker]:hidden">
                                <summary className="flex cursor-pointer items-center justify-between gap-4 p-6 font-semibold text-lg hover:text-corporate-green transition-colors">
                                    {item.q}
                                    <span className="relative flex shrink-0 items-center justify-center p-1 rounded-full bg-black/5 dark:bg-white/5 transition-transform duration-300 group-open:-rotate-180">
                                        <ChevronDown className="h-5 w-5" />
                                    </span>
                                </summary>
                                <div className="px-6 pb-6 text-muted-foreground leading-relaxed">
                                    <p>{item.a}</p>
                                </div>
                            </details>
                        </Reveal>
                    ))}
                </div>
            </div>
        </section>
    );
}
