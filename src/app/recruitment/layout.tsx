import type { Metadata } from "next";
import { loadSettings } from "@/lib/recruitment/server";
import { RecruitmentFrame } from "@/components/recruitment/shared";
export const metadata: Metadata = {
  title: "Espace opportunités",
  robots: { index: false, follow: false },
  alternates: { canonical: "/recruitment" },
};
export const dynamic = "force-dynamic";
export default async function RecruitmentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { settings } = await loadSettings();
  return <RecruitmentFrame settings={settings}>{children}</RecruitmentFrame>;
}
