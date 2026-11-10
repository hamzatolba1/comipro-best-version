import type { Metadata } from "next";
import { CareerPage } from "@/components/recruitment/career-page";

export const metadata: Metadata = {
  title: "Carrières & collaborations",
  description: "Présentez votre profil à COMIPRO. Candidature publique sans compte, distincte de la demande d'adhésion.",
  alternates: { canonical: "/recrutement" },
};
export default function RecruitmentPage() { return <CareerPage/>; }
