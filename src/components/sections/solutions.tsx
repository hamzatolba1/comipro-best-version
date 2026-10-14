"use client";

import { useLanguage } from "@/i18n/language-context";
import { Reveal } from "@/components/reveal";
import { CheckCircle2, ArrowRight } from "lucide-react";
import Image from "next/image";

export function Solutions() {
    const { t } = useLanguage();

    return (
        <section id="solutions" className="py-24 md:py-32 bg-corporate-50 dark:bg-[#15171C] relative overflow-hidden border-y border-border/40">
            <div className="mx-auto max-w-7xl px-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                    
                    <div>
                        <Reveal>
                            <h2 className="text-sm font-semibold text-corporate-green uppercase tracking-wider mb-3">{t.solutions.badge}</h2>
                            <h3 className="text-3xl md:text-5xl font-bold tracking-tight text-foreground mb-6 leading-tight">{t.solutions.title}</h3>
                            <p className="text-lg text-muted-foreground mb-10 leading-relaxed max-w-xl">
                                {t.solutions.desc}
                            </p>
                        </Reveal>

                        <div className="space-y-6">
                            {t.solutions.items.map((item, i) => (
                                <Reveal key={i} delay={0.1 + (i * 0.1)}>
                                    <div className="flex gap-4">
                                        <div className="mt-1 flex-shrink-0">
                                            <div className="h-8 w-8 rounded-full bg-corporate-green/10 flex items-center justify-center">
                                                <CheckCircle2 className="h-5 w-5 text-corporate-green" />
                                            </div>
                                        </div>
                                        <div>
                                            <h4 className="text-lg font-bold mb-1">{item.title}</h4>
                                            <p className="text-muted-foreground">{item.desc}</p>
                                        </div>
                                    </div>
                                </Reveal>
                            ))}
                        </div>
                    </div>

                    <Reveal delay={0.3} className="relative h-full w-full min-h-[500px] lg:min-h-full rounded-[2.5rem] overflow-hidden border border-border shadow-2xl">
                        <div className="absolute inset-0 bg-gradient-to-tr from-corporate-green/20 to-transparent mix-blend-overlay z-10" />
                        <Image 
                            src="https://images.unsplash.com/photo-1552664730-d307ca884978?q=80&w=2070&auto=format&fit=crop"
                            alt="Strategic Planning"
                            fill
                            unoptimized
                            className="object-cover"
                        />
                        {/* Floating glass card */}
                        <div className="absolute bottom-8 left-8 right-8 glass dark:glass-dark rounded-2xl p-6 z-20">
                            <div className="flex items-center justify-between">
                                <div>
                                    <div className="text-sm font-medium text-muted-foreground mb-1">Architecture Pipeline</div>
                                    <div className="text-2xl font-bold text-foreground">100% Scalable</div>
                                </div>
                                <div className="h-12 w-12 rounded-full bg-corporate-green flex items-center justify-center text-white">
                                    <ArrowRight className="h-6 w-6" />
                                </div>
                            </div>
                        </div>
                    </Reveal>

                </div>
            </div>
        </section>
    );
}
