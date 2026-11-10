"use client";

import { ContactForm } from "@/components/contact/contact-form";
import { ArrowRight, Mail, MessageSquare, Phone } from "lucide-react";
import Link from "next/link";
import { useLanguage } from "@/i18n/language-context";
import { publicText } from "@/i18n/public";

export function ContactPageContent() {
  const { language } = useLanguage();
  const t = publicText[language].contact;
  return (
    <main lang={language} dir={language === "ar" ? "rtl" : "ltr"} className="min-h-screen bg-background pt-24 pb-24">
      <section className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="rounded-[2rem] border border-border/60 bg-[#101318] p-8 text-white shadow-2xl sm:p-12">
          <p className="text-sm font-bold uppercase tracking-wider text-emerald-300">{t.eyebrow}</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-6xl">{t.title}</h1>
          <p className="mt-5 max-w-2xl text-white/65">{t.description}</p>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
          <ContactForm />
          <aside className="space-y-4">
            <div className="rounded-[2rem] border border-border/60 bg-white p-6 shadow-sm dark:bg-[#1D2027]">
              <h2 className="text-xl font-black">{t.channels}</h2>
              <dl className="mt-5 space-y-4 text-sm">
                <div><dt className="font-bold text-muted-foreground">{t.support}</dt><dd className="mt-1 font-semibold">{t.supportDescription}</dd></div>
                <div><dt className="font-bold text-muted-foreground">{t.workingCountries}</dt><dd className="mt-1 font-semibold">{t.workingCountriesDescription}</dd></div>
                <div><dt className="font-bold text-muted-foreground">{t.response}</dt><dd className="mt-1 font-semibold">{t.responseDescription}</dd></div>
              </dl>
            </div>
          </aside>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {[
            { icon: <MessageSquare className="h-6 w-6" />, title: t.supportCenter, text: t.supportCard, href: "/support" },
            { icon: <Mail className="h-6 w-6" />, title: t.serviceRequest, text: t.serviceCard, href: "/services" },
            { icon: <Phone className="h-6 w-6" />, title: t.dashboard, text: t.dashboardCard, href: "/dashboard" },
          ].map((item) => (
            <Link key={item.title} href={item.href} className="group rounded-3xl border border-border/60 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-xl dark:bg-[#1D2027]">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-corporate-green/10 text-corporate-green">{item.icon}</div>
              <h2 className="mt-5 text-xl font-black">{item.title}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{item.text}</p>
              <div className="mt-5 inline-flex items-center gap-2 text-sm font-black text-corporate-green">{t.continue} <ArrowRight className={`h-4 w-4 transition group-hover:translate-x-1 ${language === "ar" ? "rotate-180" : ""}`} /></div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
