import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdminPage } from "@/lib/auth/server";

export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const { profile, user } = await requireAdminPage();
  const adminName = profile?.full_name || profile?.first_name || user?.email?.split("@")[0] || "Admin";

  return <AdminShell adminName={adminName} role={profile!.role}>{children}</AdminShell>;
}
