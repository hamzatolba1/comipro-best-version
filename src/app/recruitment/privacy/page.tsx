import { loadSettings } from "@/lib/recruitment/server";
import { RecruitmentPrivacy } from "@/components/recruitment/visitor";
import { loadPortal } from "@/lib/opportunities/server";
export default async function PrivacyPage() {
  const [{ settings }, portal] = await Promise.all([loadSettings(), loadPortal()]);
  return <RecruitmentPrivacy settings={settings} privacyContact={portal.configured ? portal.config.privacy_contact : ""} />;
}
