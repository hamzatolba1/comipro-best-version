import { requireAdminPage } from "@/lib/auth/server";
import { loadSettings } from "@/lib/recruitment/server";
import { RecruitmentAdmin } from "@/components/recruitment/admin";
export default async function AdminRecruitmentPage() {
  await requireAdminPage();
  const { settings, configured } = await loadSettings();
  return (
    <RecruitmentAdmin initialSettings={settings} configured={configured} />
  );
}
