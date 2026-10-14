import { loadSettings } from "@/lib/recruitment/server";
import { RecruitmentPrivacy } from "@/components/recruitment/visitor";
export default async function PrivacyPage() {
  const { settings } = await loadSettings();
  return <RecruitmentPrivacy settings={settings} />;
}
