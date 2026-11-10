"use client";
import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { useLanguage } from "@/i18n/language-context";
import { workflowNames } from "@/lib/recruitment/membership";

const copy = {
  en: { description: "Digital, field, commerce, rental, and enterprise services managed through one secure ordering, tracking, messaging, and support experience.", platform: "Platform", company: "Company", services: "Services", solutions: "Solutions", countries: "Countries", track: "Track order", about: "About", contact: "Contact", privacy: "Privacy", terms: "Terms", rights: "All rights reserved." },
  fr: { description: "Services digitaux, terrain, commerce, location et entreprise, avec commande, suivi, messagerie et assistance dans un même espace sécurisé.", platform: "Plateforme", company: "Entreprise", services: "Services", solutions: "Solutions", countries: "Pays", track: "Suivre une commande", about: "À propos", contact: "Contact", privacy: "Confidentialité", terms: "Conditions", rights: "Tous droits réservés." },
  ar: { description: "خدمات رقمية وميدانية وتجارية وتأجير وخدمات للشركات، مع الطلب والتتبع والمراسلة والدعم في مساحة آمنة واحدة.", platform: "المنصة", company: "الشركة", services: "الخدمات", solutions: "الحلول", countries: "الدول", track: "تتبع الطلب", about: "من نحن", contact: "التواصل", privacy: "الخصوصية", terms: "الشروط", rights: "جميع الحقوق محفوظة." },
};

export function Footer() {
  const { language } = useLanguage();
  const t = copy[language];
  return (
    <footer lang={language} dir={language === "ar" ? "rtl" : "ltr"} className="border-t border-border/60 bg-[#101318] text-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <BrandLogo onDark />
          </div>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-white/58">
            {t.description}
          </p>
        </div>
        <div>
          <h2 className="text-sm font-bold text-white/45">{t.platform}</h2>
          <ul className="mt-4 space-y-3 text-sm font-semibold text-white/65">
            <li><Link href="/services" className="hover:text-corporate-green">{t.services}</Link></li>
            <li><Link href="/recrutement" className="hover:text-corporate-green">{workflowNames[language].careers}</Link></li>
            <li><Link href="/recruitment" className="hover:text-corporate-green">{workflowNames[language].members}</Link></li>
            <li><Link href="/solutions" className="hover:text-corporate-green">{t.solutions}</Link></li>
            <li><Link href="/countries" className="hover:text-corporate-green">{t.countries}</Link></li>
            <li><Link href="/track-order" className="hover:text-corporate-green">{t.track}</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-bold text-white/45">{t.company}</h2>
          <ul className="mt-4 space-y-3 text-sm font-semibold text-white/65">
            <li><Link href="/about" className="hover:text-corporate-green">{t.about}</Link></li>
            <li><Link href="/contact" className="hover:text-corporate-green">{t.contact}</Link></li>
            <li><Link href="/privacy" className="hover:text-corporate-green">{t.privacy}</Link></li>
            <li><Link href="/terms" className="hover:text-corporate-green">{t.terms}</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 px-4 py-5 text-center text-xs font-semibold text-white/45">
        Copyright {new Date().getFullYear()} Comipro. {t.rights}
      </div>
    </footer>
  );
}
