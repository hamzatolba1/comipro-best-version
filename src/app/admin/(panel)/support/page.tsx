import { requireAdminPage } from "@/lib/auth/server";
import { SupportTickets } from "@/components/dashboard/support-tickets";
import { ContactInbox } from "@/components/admin/contact-inbox";
export default async function SupportPage() {
  await requireAdminPage();
  return <div className="space-y-10"><SupportTickets admin /><ContactInbox/></div>;
}
