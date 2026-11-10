import { requireUserPage } from "@/lib/auth/server";
import { OrderInbox } from "@/components/messages/order-inbox";
export default async function MessagesPage() {
  await requireUserPage();
  return <OrderInbox />;
}
