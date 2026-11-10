import { redirect } from "next/navigation";
import { MembershipApprovals } from "@/components/recruitment/admin";
import { requireAdminPage } from "@/lib/auth/server";

export default async function MembershipApprovalsPage() {
  const { profile } = await requireAdminPage();
  if (profile?.role !== "super_admin") redirect("/admin");
  return <MembershipApprovals />;
}
