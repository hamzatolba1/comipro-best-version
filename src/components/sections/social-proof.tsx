"use client";

import { useLanguage } from "@/i18n/language-context";
import { Reveal } from "@/components/reveal";

export function SocialProof() {
    const { t } = useLanguage();

    return (
        <section id="social-proof" className="py-24 md:py-32 bg-corporate-900 dark:bg-[#0A0B0E] text-white overflow-hidden relative">
            
            <div className="mx-auto max-w-7xl px-6 relative z-10">
                <div className="mb-16 md:mb-24 text-center max-w-2xl mx-auto">
                    <Reveal>
                        <h2 className="text-sm font-semibold text-corporate-green uppercase tracking-wider mb-3">{t.socialProof.badge}</h2>
                        <h3 className="text-3xl md:text-5xl font-bold tracking-tight mb-6">{t.socialProof.title}</h3>
                    </Reveal>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 mb-24">
                    {t.socialProof.stats.map((stat, i) => (
                        <Reveal key={i} delay={i * 0.1}>
                            <div className="text-center p-6 border-l border-white/10 first:border-l-0 lg:first:border-l-0">
                                <div className="text-4xl md:text-5xl font-bold text-white mb-2">{stat.value}</div>
                                <div className="text-white/60 font-medium tracking-wide uppercase text-sm">{stat.label}</div>
                            </div>
                        </Reveal>
                    ))}
                </div>

            </div>
        </section>
    );
}
