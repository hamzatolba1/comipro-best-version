import { requireUserPage } from "@/lib/auth/server";
import { SupportTickets } from "@/components/dashboard/support-tickets";
export default async function SupportPage() {
  const { user, supabase } = await requireUserPage();
  const { data } = await supabase
    .from("orders")
    .select("id,service_title,order_reference")
    .eq("user_id", user!.id)
    .order("created_at", { ascending: false })
    .limit(100);
  return (
    <SupportTickets
      orders={(data ?? []).map((order) => ({
        id: order.id,
        title: `${order.order_reference} · ${order.service_title}`,
      }))}
    />
  );
}
