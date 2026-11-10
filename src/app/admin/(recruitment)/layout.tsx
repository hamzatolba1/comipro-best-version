import { AdminShell } from "@/components/admin/admin-shell";
import { requireRecruitmentPage } from "@/lib/auth/server";

export default async function RecruitmentStaffLayout({ children }: { children: React.ReactNode }) {
  const { profile, user, permissions } = await requireRecruitmentPage();
  return <AdminShell adminName={profile?.full_name || user!.email || "Recruitment"} role={profile!.role} permissions={permissions}>{children}</AdminShell>;
}
