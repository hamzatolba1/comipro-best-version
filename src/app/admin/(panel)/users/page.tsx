import { AdminSimplePage } from "@/components/admin/admin-simple-page";
import { AdminUsersManager } from "@/components/admin/admin-users-manager";
import { createClient } from "@/lib/supabase/server";
import { Users } from "lucide-react";

type AdminUserRow = {
  id: string;
  full_name: string | null;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  company_name: string | null;
  country: string | null;
  city: string | null;
  role: "admin" | "client";
  blocked: boolean;
  created_at: string;
};

export default async function AdminUsersPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, full_name, first_name, last_name, email, phone, company_name, country, city, role, blocked, created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <AdminSimplePage
      eyebrow="Users"
      title="Manage clients and administrator access."
      description="Search, review, block, and promote accounts with role-based controls."
      icon={<Users className="h-7 w-7" />}
    >
      <AdminUsersManager initialUsers={(data ?? []) as AdminUserRow[]} />
    </AdminSimplePage>
  );
}
