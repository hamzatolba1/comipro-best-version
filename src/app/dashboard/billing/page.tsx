import { requireUserPage } from "@/lib/auth/server";
import { Billing } from "@/components/dashboard/billing";
export default async function BillingPage() {
  const { supabase, user } = await requireUserPage();
  const { data, error } = await supabase
    .from("orders")
    .select(
      "id,order_reference,service_title,payment_method,payment_status,created_at",
    )
    .eq("user_id", user!.id)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) return <p role="alert">Billing is temporarily unavailable.</p>;
  return <Billing orders={data ?? []} />;
}
