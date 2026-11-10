import type { Metadata } from "next";
import { CareerPrivacy } from "@/components/recruitment/career-page";
export const metadata: Metadata = {
  title: "Confidentialité des candidatures",
  alternates: { canonical: "/recrutement/confidentialite" },
};
export default function ApplicationPrivacy() { return <CareerPrivacy/>; }
