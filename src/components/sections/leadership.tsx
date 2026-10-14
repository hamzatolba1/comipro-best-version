"use client";

import { Reveal } from "@/components/reveal";
import { Instagram, Mail } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useLanguage } from "@/i18n/language-context";

export function Leadership() {
    const { t } = useLanguage();

    return (
        <section id="leadership" className="py-24 md:py-32 bg-muted dark:bg-card text-foreground">
            <div className="mx-auto max-w-7xl px-6">

                <div className="mb-20 text-center">
                    <Reveal>
                        <h2 className="text-sm font-semibold text-corporate-green uppercase tracking-wider mb-3">{t.leadership.section_badge}</h2>
                        <h3 className="text-3xl md:text-5xl font-bold tracking-tight text-foreground mb-6">{t.leadership.section_title}</h3>
                    </Reveal>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">

                    <Reveal delay={0.1}>
                        <div className="group relative overflow-hidden rounded-[2rem] bg-white dark:bg-neutral-900 border border-border dark:border-white/10 shadow-sm transition-all hover:shadow-lg dark:hover:bg-neutral-800/80">
                            <div className="relative aspect-[4/3] bg-gray-100 dark:bg-neutral-950 overflow-hidden">
                                <Image
                                    src="https://res.cloudinary.com/dz7h6ukik/image/upload/v1767891743/WhatsApp_Image_2026-01-08_at_6.01.48_PM_pg9cqy.jpg"
                                    alt="Anbry Abdelwahed"
                                    fill
                                    unoptimized
                                    className="object-cover object-top transition-transform duration-500 group-hover:scale-105"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-white dark:from-neutral-900 to-transparent z-10" />
                            </div>

                            <div className="p-8 md:p-10 relative z-20 -mt-10">
                                <div className="flex justify-between items-start mb-6">
                                    <div>
                                        <h4 className="text-2xl font-bold text-foreground mb-1">Anbry Abdelwahed</h4>
                                        <p className="text-corporate-green font-medium text-sm uppercase tracking-wider mb-4">{t.leadership.anbry_role}</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <a
                                            href="mailto:AnbryAbdelwahed@comipro.ma"
                                            className="h-10 w-10 flex items-center justify-center rounded-full bg-black/5 dark:bg-white/5 hover:bg-corporate-green text-foreground hover:text-white transition-colors"
                                        >
                                            <Mail className="h-5 w-5" />
                                            <span className="sr-only">Email Anbry Abdelwahed</span>
                                        </a>
                                        <Link
                                            href="https://www.instagram.com/anbry_abdelwahed/"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="h-10 w-10 flex items-center justify-center rounded-full bg-black/5 dark:bg-white/5 hover:bg-corporate-green text-foreground hover:text-white transition-colors"
                                        >
                                            <Instagram className="h-5 w-5" />
                                            <span className="sr-only">Anbry Abdelwahed Instagram</span>
                                        </Link>
                                    </div>
                                </div>
                                <p className="text-foreground/80 leading-relaxed">
                                    {t.leadership.anbry_desc}
                                </p>
                            </div>
                        </div>
                    </Reveal>

                    <Reveal delay={0.2}>
                        <div className="group relative overflow-hidden rounded-[2rem] bg-white dark:bg-neutral-900 border border-border dark:border-white/10 shadow-sm transition-all hover:shadow-lg dark:hover:bg-neutral-800/80">
                            <div className="relative aspect-[4/3] bg-gray-100 dark:bg-neutral-950 overflow-hidden">
                                <Image
                                    src="https://res.cloudinary.com/dz7h6ukik/image/upload/v1767891744/WhatsApp_Image_2026-01-08_at_6.01.10_PM_olrzxz.jpg"
                                    alt="Hamza Tolba"
                                    fill
                                    unoptimized
                                    className="object-cover object-top transition-transform duration-500 group-hover:scale-105"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-white dark:from-neutral-900 to-transparent z-10" />
                            </div>

                            <div className="p-8 md:p-10 relative z-20 -mt-10">
                                <div className="flex justify-between items-start mb-6">
                                    <div>
                                        <h4 className="text-2xl font-bold text-foreground mb-1">Hamza Tolba</h4>
                                        <p className="text-corporate-green font-medium text-sm uppercase tracking-wider mb-4">{t.leadership.hamza_role}</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <a
                                            href="mailto:hamzatolba@comipro.ma"
                                            className="h-10 w-10 flex items-center justify-center rounded-full bg-black/5 dark:bg-white/5 hover:bg-corporate-green text-foreground hover:text-white transition-colors"
                                        >
                                            <Mail className="h-5 w-5" />
                                            <span className="sr-only">Email Hamza Tolba</span>
                                        </a>
                                        <Link
                                            href="https://www.instagram.com/hamza_tolba1/"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="h-10 w-10 flex items-center justify-center rounded-full bg-black/5 dark:bg-white/5 hover:bg-corporate-green text-foreground hover:text-white transition-colors"
                                        >
                                            <Instagram className="h-5 w-5" />
                                            <span className="sr-only">Hamza Tolba Instagram</span>
                                        </Link>
                                    </div>
                                </div>
                                <p className="text-foreground/60 leading-relaxed">
                                    {t.leadership.hamza_desc}
                                </p>
                            </div>
                        </div>
                    </Reveal>

                </div>
            </div>
        </section>
    );
}
