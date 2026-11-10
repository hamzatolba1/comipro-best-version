import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { AdminSimplePage } from "@/components/admin/admin-simple-page";
import { AdminPasswordAuditManager } from "@/components/admin/password-reset-manager";
import { requireAdminPage } from "@/lib/auth/server";

export default async function AdminSecurityAuditPage() {
  const { profile } = await requireAdminPage();
  if (profile?.role !== "super_admin") redirect("/admin");
  return <AdminSimplePage eyebrow="Security" title="Password reset audit" description="Review Super Admin password resets. Passwords and credentials are never stored in this log." icon={<ShieldCheck className="size-7" />}>
    <AdminPasswordAuditManager />
  </AdminSimplePage>;
}
