import { requireAdminPage } from "@/lib/auth/server";
import { OrderInbox } from "@/components/messages/order-inbox";
export default async function AdminMessagesPage() {
  await requireAdminPage();
  return <OrderInbox admin />;
}
