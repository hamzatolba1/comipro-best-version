import { requireRecruitmentPage } from "@/lib/auth/server";
import { loadSettings } from "@/lib/recruitment/server";
import { RecruitmentAdmin } from "@/components/recruitment/admin";
import { redirect } from "next/navigation";
export default async function AdminRecruitmentPage({ searchParams }: { searchParams: Promise<{ tab?: string; member?: string }> }) {
  const { permissions } = await requireRecruitmentPage();
  const params = await searchParams;
  const requestedTab = params.tab;
  if (requestedTab === "applications") redirect("/admin/recruitment/applications");
  const networkAccess = permissions.some((permission) =>
    permission === "members.read" || permission === "opportunities.manage" || permission === "audit.read" || permission === "email.manage",
  );
  if (!networkAccess) redirect("/admin/recruitment/applications");
  const { settings, configured } = await loadSettings();
  return (
    <RecruitmentAdmin initialSettings={settings} configured={configured} permissions={permissions} initialTab={requestedTab} initialMemberId={params.member && /^[0-9a-f-]{36}$/i.test(params.member) ? params.member : undefined} />
  );
}
