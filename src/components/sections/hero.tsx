"use client";

import { useLanguage } from "@/i18n/language-context";
import { Reveal } from "@/components/reveal";
import { ArrowRight, PlayCircle, Users } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

export function Hero() {
    const { t } = useLanguage();

    return (
        <section id="hero" className="relative min-h-[90vh] flex items-center justify-center pt-24 pb-16 sm:pt-32 sm:pb-20 md:pt-40 md:pb-32 overflow-hidden bg-background">
            {/* SaaS Abstract Background */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] sm:w-[800px] h-[400px] sm:h-[600px] bg-corporate-green/10 dark:bg-corporate-green/15 rounded-full blur-[100px] sm:blur-[120px] pointer-events-none -z-10" />
            
            <div className="mx-auto max-w-7xl px-4 sm:px-6 relative z-10 w-full">
                <div className="text-center max-w-4xl mx-auto flex flex-col items-center">
                    <Reveal delay={0.1}>
                        <div className="inline-flex items-center rounded-full border border-corporate-green/30 bg-corporate-green/5 dark:bg-corporate-green/10 px-3 py-1.5 text-xs sm:px-4 sm:text-sm font-semibold text-corporate-green mb-6 sm:mb-8 shadow-sm">
                            <span className="flex h-2 w-2 rounded-full bg-corporate-green mr-2 animate-pulse"></span>
                            {t.hero.badge}
                        </div>
                    </Reveal>
                    
                    <Reveal delay={0.2}>
                        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-foreground mb-6 sm:mb-8 leading-[1.12] sm:leading-[1.1]">
                            {t.hero.title_1} <br className="hidden sm:block" />
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-corporate-green to-teal-500">
                                {t.hero.title_bold}
                            </span> {t.hero.title_2}
                        </h1>
                    </Reveal>

                    <Reveal delay={0.3}>
                        <p className="text-base sm:text-xl text-muted-foreground mb-8 sm:mb-10 max-w-2xl mx-auto leading-relaxed">
                            {t.hero.description}
                        </p>
                    </Reveal>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full sm:w-auto">
                        <Reveal delay={0.4} className="w-full sm:w-auto">
                            <Link
                                href="/services"
                                className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-corporate-green px-8 py-4 text-base font-semibold text-white shadow-lg transition-all hover:bg-corporate-green-hover hover:scale-105 active:scale-95 ring-1 ring-corporate-green"
                            >
                                {t.hero.start}
                                <ArrowRight className="h-5 w-5" />
                            </Link>
                        </Reveal>
                        <Reveal delay={0.5} className="w-full sm:w-auto">
                            <Link
                                href="/how-it-works"
                                className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-full glass dark:glass-dark px-8 py-4 text-base font-semibold text-foreground shadow-sm transition-all hover:bg-black/5 dark:hover:bg-white/5 hover:scale-105 active:scale-95 ring-1 ring-border"
                            >
                                {t.hero.explore}
                                <PlayCircle className="h-5 w-5 text-muted-foreground" />
                            </Link>
                        </Reveal>
                    </div>
                    <Link href="/recruitment" data-testid="home-members-cta" className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-corporate-green/40 px-5 py-3 text-sm font-semibold text-corporate-green hover:bg-corporate-green/10">
                        <Users size={18} /> {t.hero.joinMembers} <ArrowRight size={16} />
                    </Link>
                    <Link href="/recrutement" data-testid="home-careers-cta" className="mt-2 inline-flex min-h-10 items-center justify-center px-4 py-2 text-sm font-semibold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                        {t.hero.careers}
                    </Link>
                </div>

                {/* SaaS UI Mockup Presentation */}
                <Reveal delay={0.6} className="mt-14 sm:mt-20 lg:mt-28 relative mx-auto max-w-5xl">
                    <div className="relative rounded-[2rem] border border-border/50 bg-white/50 dark:bg-[#1A1D24]/50 backdrop-blur-xl shadow-2xl overflow-hidden aspect-[16/9] ring-1 ring-black/5 dark:ring-white/10">
                        <div className="absolute top-0 left-0 right-0 h-10 border-b border-border/50 bg-black/5 dark:bg-white/5 flex items-center px-4 gap-2">
                            <div className="h-3 w-3 rounded-full bg-red-400" />
                            <div className="h-3 w-3 rounded-full bg-amber-400" />
                            <div className="h-3 w-3 rounded-full bg-green-400" />
                        </div>
                        <div className="w-full h-full pt-10 relative bg-gray-50/50 dark:bg-[#15171C]/50">
                            <Image 
                                src="https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=2426&auto=format&fit=crop"
                                alt="Dashboard Interface"
                                fill
                                unoptimized
                                className="object-cover object-top opacity-50 dark:opacity-30 mix-blend-luminosity"
                            />
                            {/* Overlay Gradient to blend UI naturally */}
                            <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent z-10" />
                        </div>
                    </div>
                </Reveal>
            </div>
        </section>
    );
}
