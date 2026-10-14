import { loadSettings } from "@/lib/recruitment/server";
import { RecruitmentIntro } from "@/components/recruitment/visitor";
export default async function RecruitmentPage() {
  const { settings } = await loadSettings();
  return <RecruitmentIntro settings={settings} />;
}
