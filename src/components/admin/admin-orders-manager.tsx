"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import {
  orderStatuses,
  isOrderStatus,
  canTransitionOrder,
} from "@/lib/orders/status";
import { cn } from "@/lib/utils";
import { Loader2, MessageSquare, PackageCheck } from "lucide-react";
import React from "react";
import { toast } from "sonner";
import { useRealtimeRefresh } from "@/lib/realtime/use-realtime-refresh";
import { useLanguage } from "@/i18n/language-context";
import { operationsText, localizedOrderStatus } from "@/i18n/operations";

type AdminOrder = {
  id: string;
  user_id: string;
  order_reference?: string | null;
  service_title: string | null;
  service_type: string | null;
  country: string | null;
  city: string | null;
  status: string;
  payment_method: string | null;
  payment_status: string | null;
  requirements: string | null;
  created_at: string;
};

export function AdminOrdersManager({
  initialOrders,
}: {
  initialOrders: AdminOrder[];
}) {
  const [orders, setOrders] = React.useState(initialOrders);
  const [savingId, setSavingId] = React.useState<string | null>(null);
  const [page, setPage] = React.useState(1),
    [total, setTotal] = React.useState(initialOrders.length),
    [search, setSearch] = React.useState(""),
    [filter, setFilter] = React.useState("");
  const [failed, setFailed] = React.useState(false),
    [revision, setRevision] = React.useState(0);
  const { language } = useLanguage(),
    t = operationsText[language];
  const refresh = async () => {
    setRevision((value) => value + 1);
  };
  useRealtimeRefresh("admin-orders", [{ table: "orders" }], refresh);
  React.useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void fetch(
        `/api/admin/orders?${new URLSearchParams({ page: String(page), limit: "25", search, status: filter })}`,
        { cache: "no-store", signal: controller.signal },
      )
        .then(async (response) => {
          if (!response.ok) throw new Error("load");
          const body = await response.json();
          if (!controller.signal.aborted) {
            setOrders(body.orders);
            setTotal(body.total);
            setFailed(false);
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) setFailed(true);
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [page, search, filter, revision]);

  const updateStatus = async (orderId: string, status: string) => {
    const expectedStatus = orders.find((order) => order.id === orderId)?.status;
    if (status === expectedStatus || savingId) return;
    setSavingId(orderId);
    try {
      const response = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId,
          status,
          expectedStatus,
          note: `Admin changed status to ${status}.`,
        }),
      });
      const body = await response.json();

      if (!response.ok) {
        toast.error(body.error ?? "Could not update order.");
        return;
      }

      setOrders((current) =>
        current.map((order) =>
          order.id === orderId
            ? { ...order, status: body.order.status }
            : order,
        ),
      );
      toast.success("Order status updated.");
    } catch {
      toast.error(
        "Connection failed. Refresh to check the current order status.",
      );
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_220px]">
        <input
          aria-label={t.search}
          placeholder={t.search}
          value={search}
          maxLength={100}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          className="h-11 min-w-0 rounded-md border border-white/20 bg-black/20 px-3 text-white"
        />
        <select
          aria-label={t.status}
          value={filter}
          onChange={(event) => {
            setFilter(event.target.value);
            setPage(1);
          }}
          className="h-11 rounded-md border border-white/20 bg-[#111214] px-3 text-white"
        >
          <option value="">{t.all}</option>
          {orderStatuses.map((status) => (
            <option key={status} value={status}>
              {localizedOrderStatus(status, language)}
            </option>
          ))}
        </select>
      </div>
      {failed && (
        <p role="alert" className="text-red-300">
          {t.failed}
        </p>
      )}
      {!orders.length && (
        <Card className="border-white/10 bg-white/[0.04] text-white">
          <CardBody>
            <PackageCheck className="h-8 w-8 text-white/30" />
            <p className="mt-3">{t.empty}</p>
          </CardBody>
        </Card>
      )}
      <div className="flex items-center gap-4 text-sm text-white/70">
        <button
          disabled={page === 1}
          onClick={() => setPage(page - 1)}
          className="min-h-11 disabled:opacity-40"
        >
          {t.previous}
        </button>
        <span>
          {page} / {Math.max(1, Math.ceil(total / 25))}
        </span>
        <button
          disabled={page * 25 >= total}
          onClick={() => setPage(page + 1)}
          className="min-h-11 disabled:opacity-40"
        >
          {t.next}
        </button>
      </div>
      {orders.map((order) => (
        <article
          key={order.id}
          className="rounded-[1.5rem] border border-white/10 bg-white/[0.04] p-5 text-white shadow-xl shadow-black/10"
        >
          <div className="grid gap-5 lg:grid-cols-[1fr_260px] lg:items-start">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="border-emerald-400/20 bg-emerald-400/10 text-emerald-300">
                  {order.service_type ?? "online"}
                </Badge>
                <Badge className="border-white/10 bg-white/10 text-white/70">
                  {order.payment_method ?? "cash"}
                </Badge>
                <Badge className="border-white/10 bg-white/10 text-white/70">
                  {order.payment_status ?? "pending"}
                </Badge>
              </div>
              <h2 className="mt-3 text-xl font-black">
                {order.service_title ?? "Service order"}
              </h2>
              <p className="mt-1 text-xs text-white/45">
                #{order.order_reference ?? order.id.slice(0, 8).toUpperCase()} /{" "}
                {new Date(order.created_at).toLocaleString()}
                {order.country
                  ? ` / ${order.country}${order.city ? `, ${order.city}` : ""}`
                  : ""}
              </p>
              {order.requirements ? (
                <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-white/60">
                  {order.requirements}
                </p>
              ) : null}
            </div>

            <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
              <label
                htmlFor={`status-${order.id}`}
                className="text-xs font-black uppercase tracking-[0.18em] text-white/45"
              >
                {t.status}
              </label>
              <div className="mt-3 flex gap-2">
                <select
                  id={`status-${order.id}`}
                  value={order.status}
                  onChange={(event) =>
                    updateStatus(order.id, event.target.value)
                  }
                  disabled={savingId === order.id}
                  className={cn(
                    "h-11 min-w-0 flex-1 rounded-xl border border-white/10 bg-black/30 px-3 text-sm font-bold outline-none",
                    savingId === order.id && "opacity-60",
                  )}
                >
                  {orderStatuses
                    .filter(
                      (status) =>
                        isOrderStatus(order.status) &&
                        canTransitionOrder(order.status, status),
                    )
                    .map((status) => (
                      <option
                        key={status}
                        value={status}
                        className="bg-[#111214]"
                      >
                        {localizedOrderStatus(status, language)}
                      </option>
                    ))}
                </select>
                <Button
                  variant="secondary"
                  className="h-11 w-11 rounded-xl px-0"
                  disabled
                >
                  {savingId === order.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <MessageSquare className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
