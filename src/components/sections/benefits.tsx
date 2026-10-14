"use client";

import { useLanguage } from "@/i18n/language-context";
import { Reveal } from "@/components/reveal";
import { Check } from "lucide-react";

export function Benefits() {
    const { t } = useLanguage();

    return (
        <section id="benefits" className="py-24 md:py-32 bg-background relative overflow-hidden">
            <div className="mx-auto max-w-7xl px-6">
                <div className="mb-16 md:mb-24 text-center max-w-2xl mx-auto">
                    <Reveal>
                        <h2 className="text-sm font-semibold text-corporate-green uppercase tracking-wider mb-3">{t.benefits.badge}</h2>
                        <h3 className="text-3xl md:text-5xl font-bold tracking-tight text-foreground mb-6">{t.benefits.title}</h3>
                    </Reveal>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {t.benefits.items.map((item, i) => (
                        <Reveal key={i} delay={i * 0.1}>
                            <div className="flex flex-col p-8 rounded-[2rem] bg-corporate-50 dark:bg-[#1D2027] h-full relative overflow-hidden group">
                                <div className="absolute top-0 right-0 w-32 h-32 bg-corporate-green/5 rounded-full blur-2xl -mr-10 -mt-10 group-hover:bg-corporate-green/10 transition-colors" />
                                
                                <div className="h-10 w-10 rounded-full bg-corporate-green/10 flex items-center justify-center mb-6">
                                    <Check className="h-5 w-5 text-corporate-green" />
                                </div>
                                <h4 className="text-xl font-bold mb-3 relative z-10">{item.title}</h4>
                                <p className="text-muted-foreground leading-relaxed relative z-10">{item.desc}</p>
                            </div>
                        </Reveal>
                    ))}
                </div>
            </div>
        </section>
    );
}
