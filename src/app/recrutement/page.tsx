import type { Metadata } from "next";
import Link from "next/link";
import { BriefcaseBusiness, Check } from "lucide-react";
import { ApplicationForm } from "@/components/recruitment/application-form";
import { Footer } from "@/components/layout/footer";

export const metadata: Metadata = {
  title: "Recrutement",
  description:
    "Présentez votre profil à COMIPRO. Candidature publique sans compte, examinée par notre équipe.",
  alternates: { canonical: "/recrutement" },
};
export default function RecruitmentPage() {
  return (
    <div lang="fr" className="recruitment bg-background text-foreground">
      <main className="mx-auto grid max-w-6xl gap-12 px-4 pb-16 pt-28 sm:px-6 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
        <section className="self-start lg:sticky lg:top-28">
          <BriefcaseBusiness className="mb-5 text-corporate-green" size={32} />
          <p className="mb-3 text-sm font-semibold text-corporate-green">
            Carrières & collaborations
          </p>
          <h1 className="text-3xl font-bold leading-tight sm:text-4xl">
            Recrutement COMIPRO
          </h1>
          <p className="mt-5 leading-relaxed text-muted-foreground">
            Présentez votre profil et le domaine dans lequel vous souhaitez
            collaborer avec COMIPRO. Les candidatures spontanées sont les
            bienvenues.
          </p>
          <ol className="mt-8 grid gap-5 text-sm leading-relaxed">
            <li className="flex gap-3">
              <Check size={18} className="mt-1 shrink-0 text-corporate-green" />
              <span>
                Renseignez vos coordonnées et votre domaine d’intérêt.
              </span>
            </li>
            <li className="flex gap-3">
              <Check size={18} className="mt-1 shrink-0 text-corporate-green" />
              <span>Notre équipe examine votre candidature.</span>
            </li>
            <li className="flex gap-3">
              <Check size={18} className="mt-1 shrink-0 text-corporate-green" />
              <span>
                Nous vous contactons si une opportunité correspond à votre
                profil.
              </span>
            </li>
          </ol>
          <p className="mt-8 text-sm leading-relaxed text-muted-foreground">
            Aucun compte ni CV n’est nécessaire pour cette première prise de
            contact. Ces domaines ne constituent pas une liste de postes
            actuellement ouverts.
          </p>
          <Link
            href="/recruitment"
            className="mt-8 inline-flex text-sm underline"
          >
            Accéder à l’espace membres et parrainage
          </Link>
        </section>
        <section
          id="candidature"
          className="min-w-0 border-t border-border pt-7 lg:border-s lg:border-t-0 lg:ps-10 lg:pt-0"
        >
          <ApplicationForm />
        </section>
      </main>
      <Footer />
    </div>
  );
}
