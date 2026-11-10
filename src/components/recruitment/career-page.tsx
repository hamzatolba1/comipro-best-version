"use client";
import Link from "next/link";
import { BriefcaseBusiness, Check } from "lucide-react";
import { careerCopy } from "@/lib/recruitment/career-copy";
import { ApplicationForm } from "./application-form";
import { useRecruitmentLanguage } from "./shared";
import { Footer } from "@/components/layout/footer";

export function CareerPage() {
  const { language } = useRecruitmentLanguage();
  const t = careerCopy[language];
  return <div lang={language} dir={language === "ar" ? "rtl" : "ltr"} className="recruitment bg-background text-foreground">
    <main className="mx-auto grid max-w-6xl gap-12 px-4 pb-16 pt-28 sm:px-6 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
      <section className="self-start lg:sticky lg:top-28">
        <BriefcaseBusiness className="mb-5 text-corporate-green" size={32}/>
        <p className="mb-3 text-sm font-semibold text-corporate-green">COMIPRO</p>
        <h1 className="text-3xl font-bold leading-tight sm:text-4xl">{t.title}</h1>
        <p className="mt-5 leading-relaxed text-muted-foreground">{t.description}</p>
        <ol className="mt-8 grid gap-5 text-sm leading-relaxed">{t.steps.map((step) => <li key={step} className="flex gap-3"><Check size={18} className="mt-1 shrink-0 text-corporate-green"/><span>{step}</span></li>)}</ol>
        <p className="mt-8 text-sm leading-relaxed text-muted-foreground">{t.note}</p>
        <Link href="/recruitment" className="mt-8 inline-flex min-h-11 items-center text-sm underline">{t.members}</Link>
      </section>
      <section id="candidature" className="min-w-0 border-t border-border pt-7 lg:border-s lg:border-t-0 lg:ps-10 lg:pt-0"><ApplicationForm/></section>
    </main>
    <Footer/>
  </div>;
}

export function CareerPrivacy() {
  const { language } = useRecruitmentLanguage();
  const t = careerCopy[language];
  const paragraphs = language === "ar" ? [
    "تجمع COMIPRO اسمك ورقم هاتفك ومدينتك ومجال اهتمامك والمعلومات الاختيارية التي تقدمها لمراجعة طلب ترشحك والتواصل معك.",
    "لا ينشر طلبك. لا يطلع عليه إلا المسؤولون المخولون. مسار الترشح منفصل عن الإحالات والعضوية.",
    "لا ترسل وثائق الهوية أو البيانات الصحية أو غيرها من المعلومات الحساسة في الحقول النصية. لا نطلب سيرة ذاتية في هذه المرحلة.",
    "يمكنك الاستفسار عن الاحتفاظ بطلبك وطلب الاطلاع على بياناتك أو تصحيحها أو حذفها بالتواصل معنا وذكر مرجع الطلب. يجب على COMIPRO التحقق من هويتك قبل مشاركة البيانات الشخصية أو تعديلها.",
  ] : language === "en" ? [
    "COMIPRO collects your name, phone number, city, area of interest, and any optional information you choose to provide so we can review your application and contact you.",
    "Your application is not published and is available only to authorized administrators. This application process is separate from referrals and member-network access.",
    "Do not include identity documents, health information, or other sensitive data in the text fields. A CV is not requested at this stage.",
    "You may ask about retention and request access to, correction of, or deletion of your information by contacting us and providing your application reference. COMIPRO will verify your identity before disclosing or changing personal data.",
  ] : [
    "COMIPRO recueille votre nom, votre téléphone, votre ville, votre domaine d'intérêt et les informations facultatives que vous choisissez de fournir pour examiner votre candidature et vous contacter.",
    "Votre candidature n'est pas publiée. Elle est accessible uniquement aux administrateurs autorisés. Le parcours de candidature est distinct du parrainage et de l'adhésion à l'espace membres.",
    "Ne transmettez pas de documents d'identité, de données médicales ou d'autres informations sensibles dans les zones de texte. Aucun CV n'est demandé à cette étape.",
    "Vous pouvez demander des informations sur la conservation de votre candidature ainsi que l'accès, la rectification ou la suppression de vos données en nous contactant et en indiquant votre référence de candidature. COMIPRO doit vérifier votre identité avant de communiquer ou modifier des données personnelles.",
  ];
  return <main lang={language} dir={language === "ar" ? "rtl" : "ltr"} className="mx-auto max-w-3xl space-y-6 px-4 pb-16 pt-28 leading-relaxed">
    <h1 className="text-3xl font-bold">{t.privacy}</h1>
    {paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
    <div className="flex flex-wrap gap-4"><Link className="r-secondary" href="/contact">COMIPRO · {language === "ar" ? "تواصل معنا" : language === "en" ? "Contact us" : "Nous contacter"}</Link><Link className="r-secondary" href="/recrutement">{t.title}</Link></div>
  </main>;
}
