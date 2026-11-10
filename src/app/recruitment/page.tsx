import { loadSettings } from "@/lib/recruitment/server";
import { RecruitmentIntro } from "@/components/recruitment/visitor";
import { loadPortal } from "@/lib/opportunities/server";
export default async function RecruitmentPage() {
  const { settings } = await loadSettings();
  const { config, configured } = await loadPortal();
  return <RecruitmentIntro settings={settings} portal={config} configured={configured} />;
}
