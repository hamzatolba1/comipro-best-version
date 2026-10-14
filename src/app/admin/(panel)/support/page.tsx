import { requireAdminPage } from "@/lib/auth/server";
import { SupportTickets } from "@/components/dashboard/support-tickets";
export default async function SupportPage() {
  await requireAdminPage();
  return <SupportTickets admin />;
}
