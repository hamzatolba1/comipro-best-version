"use client";

import { useLanguage } from "@/i18n/language-context";
import { Reveal } from "@/components/reveal";

export function HowItWorks() {
    const { t } = useLanguage();

    return (
        <section id="how-it-works" className="py-24 md:py-32 bg-corporate-50 dark:bg-[#111214] border-y border-border/40">
            <div className="mx-auto max-w-7xl px-6">
                <div className="mb-16 md:mb-24 text-center max-w-2xl mx-auto">
                    <Reveal>
                        <h2 className="text-sm font-semibold text-corporate-green uppercase tracking-wider mb-3">{t.howItWorks.badge}</h2>
                        <h3 className="text-3xl md:text-5xl font-bold tracking-tight text-foreground mb-6">{t.howItWorks.title}</h3>
                    </Reveal>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                    {t.howItWorks.items.map((item, i) => (
                        <Reveal key={i} delay={i * 0.15}>
                            <div className="relative group">
                                {/* Connector Line (Desktop only) */}
                                {i < t.howItWorks.items.length - 1 && (
                                    <div className="hidden lg:block absolute top-8 left-1/2 w-full h-[2px] bg-border/50 -z-10 group-hover:bg-corporate-green/30 transition-colors" />
                                )}
                                
                                <div className="flex flex-col items-center text-center">
                                    <div className="h-16 w-16 rounded-full bg-white dark:bg-[#1D2027] border-2 border-corporate-green flex items-center justify-center text-xl font-bold text-corporate-green mb-6 shadow-sm group-hover:bg-corporate-green group-hover:text-white transition-all duration-300">
                                        0{i + 1}
                                    </div>
                                    <h4 className="text-xl font-bold mb-3">{item.title}</h4>
                                    <p className="text-muted-foreground leading-relaxed">{item.desc}</p>
                                </div>
                            </div>
                        </Reveal>
                    ))}
                </div>
            </div>
        </section>
    );
}
