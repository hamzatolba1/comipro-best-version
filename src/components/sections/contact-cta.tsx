"use client";

import { useLanguage } from "@/i18n/language-context";
import { Reveal } from "@/components/reveal";
import { ArrowRight, Instagram } from "lucide-react";

export function ContactCTA() {
    const { t } = useLanguage();

    return (
        <section id="contact" className="py-24 md:py-32 bg-background relative overflow-hidden">
            <div className="absolute inset-0 bg-corporate-green/5 dark:bg-corporate-green/10" />
            <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-corporate-green/30 to-transparent" />
            
            <div className="mx-auto max-w-4xl px-6 relative z-10 text-center">
                <Reveal>
                    <div className="inline-flex items-center rounded-full bg-corporate-green/10 px-4 py-1.5 text-sm font-semibold text-corporate-green mb-8 shadow-sm">
                        {t.contact.badge}
                    </div>
                    <h2 className="text-4xl md:text-6xl font-extrabold tracking-tight text-foreground mb-6">
                        {t.contact.title}
                    </h2>
                    <p className="text-xl text-muted-foreground mb-12 max-w-2xl mx-auto leading-relaxed">
                        {t.contact.desc}
                    </p>
                </Reveal>

                <Reveal delay={0.2} className="flex flex-col sm:flex-row items-center justify-center gap-4">
                    <a
                        href="mailto:contact@comipro.ma"
                        className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-corporate-green px-8 py-4 text-base font-semibold text-white shadow-lg transition-all hover:bg-corporate-green-hover hover:scale-105 active:scale-95"
                    >
                        {t.contact.getStarted}
                        <ArrowRight className="h-5 w-5" />
                    </a>
                    <a
                        href="https://www.instagram.com/comipro_officiel/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-full glass dark:glass-dark px-8 py-4 text-base font-semibold text-foreground shadow-sm transition-all hover:bg-black/5 dark:hover:bg-white/5 hover:scale-105 active:scale-95"
                    >
                        <Instagram className="h-5 w-5 text-pink-500" />
                        {t.contact.instagram}
                    </a>
                </Reveal>
            </div>
        </section>
    );
}
