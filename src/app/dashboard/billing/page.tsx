import { requireUserPage } from "@/lib/auth/server";
import { Billing } from "@/components/dashboard/billing";
import { cookies } from "next/headers";
import { LANGUAGE_COOKIE, languageFromCookie } from "@/i18n/locale";
import { dashboardPageText } from "@/i18n/dashboard-pages";
export default async function BillingPage() {
  const cookieStore = await cookies();
  const language = languageFromCookie(cookieStore.get(LANGUAGE_COOKIE)?.value);
  const { supabase, user } = await requireUserPage();
  const { data, error } = await supabase
    .from("orders")
    .select(
      "id,order_reference,service_title,payment_method,payment_status,created_at",
    )
    .eq("user_id", user!.id)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) return <p role="alert">{dashboardPageText[language].serviceManagement.billingUnavailable}</p>;
  return <Billing orders={data ?? []} />;
}
