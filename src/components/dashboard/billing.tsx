"use client";
import Link from "next/link";
import { useLanguage } from "@/i18n/language-context";
import { portalText } from "@/i18n/portal";
type BillingOrder = {
  id: string;
  order_reference: string;
  service_title: string;
  payment_method: "cash" | "bank_transfer";
  payment_status: string;
  created_at: string;
};
export function Billing({ orders }: { orders: BillingOrder[] }) {
  const { language } = useLanguage();
  const t = portalText[language];
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">{t.billing}</h1>
        <Link className="text-sm underline" href="/payment-policy">
          {t.instructions}
        </Link>
      </div>
      {orders.length ? (
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="min-w-[650px] w-full text-sm">
            <thead className="bg-muted">
              <tr>
                {[t.order, t.method, t.payment, t.date].map((label) => (
                  <th key={label} className="p-4 text-start">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="border-t border-border">
                  <td className="p-4">
                    <Link
                      href="/dashboard/orders"
                      className="font-semibold underline"
                    >
                      {order.order_reference}
                    </Link>
                    <p className="mt-1 text-muted-foreground">
                      {order.service_title}
                    </p>
                  </td>
                  <td className="p-4">
                    {order.payment_method === "bank_transfer"
                      ? t.bank_transfer
                      : t.cash}
                  </td>
                  <td className="p-4">
                    {order.payment_status.replaceAll("_", " ")}
                  </td>
                  <td className="p-4">
                    {new Date(order.created_at).toLocaleDateString(language)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="py-10 text-muted-foreground">{t.emptyBilling}</p>
      )}
    </div>
  );
}
