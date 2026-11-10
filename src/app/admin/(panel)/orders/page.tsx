import { AdminOrdersManager } from "@/components/admin/admin-orders-manager";
import { AdminSimplePage } from "@/components/admin/admin-simple-page";
import { createClient } from "@/lib/supabase/server";
import { PackageCheck } from "lucide-react";
import { assertQuerySucceeded } from "@/lib/server/query";

type AdminOrderRow = {
  id: string;
  user_id: string;
  order_reference: string | null;
  service_title: string | null;
  service_type: string | null;
  country: string | null;
  city: string | null;
  requirements: string | null;
  status: string;
  payment_method: string | null;
  payment_status: string | null;
  created_at: string;
};

export default async function AdminOrdersPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select("id, user_id, order_reference, service_title, service_type, country, city, requirements, status, payment_method, payment_status, created_at")
    .order("created_at", { ascending: false })
    .limit(25);
  assertQuerySucceeded(error, "admin.orders");

  return (
    <AdminSimplePage
      eyebrow="Orders"
      title="Manage client requests and delivery status."
      description="Update status, trigger client notifications, and preserve every order movement in the timeline."
      icon={<PackageCheck className="h-7 w-7" />}
    >
      <AdminOrdersManager initialOrders={(data ?? []) as AdminOrderRow[]} />
    </AdminSimplePage>
  );
}
