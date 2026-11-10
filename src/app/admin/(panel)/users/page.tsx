import { AdminSimplePage } from "@/components/admin/admin-simple-page";
import { AdminUsersManager } from "@/components/admin/admin-users-manager";
import { Users } from "lucide-react";

export default function AdminUsersPage() {
  return <AdminSimplePage eyebrow="Accounts & roles" title="User accounts" description="Manage website login profiles, roles, and account access. Career applications are separate and live under Job applications; member access requests are under Pending member approvals." icon={<Users className="h-7 w-7"/>}><AdminUsersManager/></AdminSimplePage>;
}
