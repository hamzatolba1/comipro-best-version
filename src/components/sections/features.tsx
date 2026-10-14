"use client";

import { useLanguage } from "@/i18n/language-context";
import { Reveal } from "@/components/reveal";
import { LineChart, Hexagon, Globe2, Zap, BarChart3, Users } from "lucide-react";

export function Features() {
    const { t } = useLanguage();

    const icons = [
        <LineChart key="1" className="h-6 w-6 text-blue-500" />,
        <Hexagon key="2" className="h-6 w-6 text-purple-500" />,
        <Globe2 key="3" className="h-6 w-6 text-green-500" />,
        <Zap key="4" className="h-6 w-6 text-yellow-500" />,
        <BarChart3 key="5" className="h-6 w-6 text-indigo-500" />,
        <Users key="6" className="h-6 w-6 text-pink-500" />
    ];

    return (
        <section id="features" className="py-24 md:py-32 bg-background relative overflow-hidden">
            <div className="mx-auto max-w-7xl px-6">
                <div className="mb-16 md:mb-24 text-center max-w-2xl mx-auto">
                    <Reveal>
                        <h2 className="text-sm font-semibold text-corporate-green uppercase tracking-wider mb-3">{t.features.badge}</h2>
                        <h3 className="text-3xl md:text-5xl font-bold tracking-tight text-foreground mb-6">{t.features.title}</h3>
                    </Reveal>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
                    {t.features.items.map((item, i) => (
                        <Reveal key={i} delay={i * 0.1}>
                            <div className="h-full group p-8 rounded-3xl bg-white dark:bg-[#1D2027] border border-border/40 shadow-sm transition-all hover:shadow-lg dark:hover:bg-[#22252C]">
                                <div className="h-12 w-12 rounded-2xl bg-black/5 dark:bg-white/5 flex items-center justify-center mb-6 ring-1 ring-border/50 group-hover:scale-110 transition-transform">
                                    {icons[i] || <Zap className="h-6 w-6" />}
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
