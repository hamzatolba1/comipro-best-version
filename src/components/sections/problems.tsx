"use client";

import { useLanguage } from "@/i18n/language-context";
import { Reveal } from "@/components/reveal";
import { AlertCircle, TrendingDown, Layers } from "lucide-react";

export function Problems() {
    const { t } = useLanguage();

    const icons = [
        <TrendingDown key="1" className="h-6 w-6 text-red-500" />,
        <Layers key="2" className="h-6 w-6 text-orange-500" />,
        <AlertCircle key="3" className="h-6 w-6 text-purple-500" />
    ];

    return (
        <section id="problems" className="py-24 md:py-32 bg-background relative overflow-hidden">
            <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-red-500/5 rounded-full blur-3xl -z-10" />
            
            <div className="mx-auto max-w-7xl px-6 relative z-10">
                <div className="mb-16 md:mb-24 text-center max-w-2xl mx-auto">
                    <Reveal>
                        <h2 className="text-sm font-semibold text-red-500 uppercase tracking-wider mb-3">{t.problems.badge}</h2>
                        <h3 className="text-3xl md:text-5xl font-bold tracking-tight text-foreground mb-6">{t.problems.title}</h3>
                    </Reveal>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {t.problems.items.map((item, i) => (
                        <Reveal key={i} delay={i * 0.1}>
                            <div className="h-full group relative p-8 rounded-[2rem] bg-white dark:bg-[#1D2027] border border-border/50 shadow-sm transition-all hover:shadow-md hover:-translate-y-1">
                                <div className="h-12 w-12 rounded-2xl bg-black/5 dark:bg-white/5 flex items-center justify-center mb-6 ring-1 ring-border/50">
                                    {icons[i] || <AlertCircle className="h-6 w-6" />}
                                </div>
                                <h4 className="text-xl font-bold mb-3">{item.title}</h4>
                                <p className="text-muted-foreground leading-relaxed">{item.desc}</p>
                            </div>
                        </Reveal>
                    ))}
                </div>
            </div>
        </section>
    );
}
