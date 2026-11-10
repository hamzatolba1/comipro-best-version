"use client";

import { createClient } from "@/lib/supabase/client";
import { type OrderStatus } from "@/lib/orders/status";
import { OrderHistory } from "@/components/dashboard/order-history";
import { useRealtimeRefresh } from "@/lib/realtime/use-realtime-refresh";
import { useLanguage } from "@/i18n/language-context";
import { operationsText, localizedOrderStatus } from "@/i18n/operations";
import { getServiceBySlug } from "@/lib/services/catalog";
import { dashboardPageText } from "@/i18n/dashboard-pages";
import { formatLocaleDate } from "@/i18n/locale";
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  Loader2,
  MessageSquare,
  Package,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type Order = {
  id: string;
  order_reference: string | null;
  status: OrderStatus;
  created_at: string;
  updated_at: string;
  service_slug: string | null;
  service_title: string | null;
  service_type: string | null;
  country: string | null;
  city: string | null;
  requirements: string | null;
  payment_method: "cash" | "bank_transfer" | null;
  payment_status: string | null;
  payment_proof_url: string | null;
  messages: { count: number }[];
};

function statusStyle(status: OrderStatus) {
  if (
    ["cancelled", "refunded", "payment_rejected", "quote_rejected"].includes(
      status,
    )
  ) {
    return "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-200";
  }
  if (["completed", "payment_approved"].includes(status)) {
    return "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200";
  }
  if (
    [
      "in_progress",
      "scheduled",
      "client_review",
      "revision_requested",
    ].includes(status)
  ) {
    return "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-200";
  }
  if (
    [
      "quote_sent",
      "quote_prepared",
      "quote_accepted",
      "awaiting_payment",
      "payment_under_review",
    ].includes(status)
  ) {
    return "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-200";
  }
  return "bg-yellow-100 text-yellow-800 dark:bg-yellow-500/15 dark:text-yellow-200";
}

function statusIcon(status: OrderStatus) {
  if (status === "cancelled") return <XCircle className="h-4 w-4" />;
  if (status === "completed" || status === "payment_approved")
    return <CheckCircle2 className="h-4 w-4" />;
  if (
    status === "submitted" ||
    status === "under_review" ||
    status === "information_required"
  )
    return <AlertCircle className="h-4 w-4" />;
  return <Clock className="h-4 w-4" />;
}

export default function OrdersTrackingPage() {
  const supabase = useMemo(() => createClient(), []);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState(""),
    [failed, setFailed] = useState(false),
    [page, setPage] = useState(1),
    [total, setTotal] = useState(0);
  const { language } = useLanguage(),
    t = operationsText[language],
    copy = dashboardPageText[language].orders;
  const version = useRef(0);
  const loadOrders = useCallback(async () => {
    const request = ++version.current;
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      const { data, error, count } = await supabase
        .from("orders")
        .select(
          "id, order_reference, status, created_at, updated_at, service_slug, service_title, service_type, country, city, requirements, payment_method, payment_status, payment_proof_url, messages(count)",
          { count: "exact" },
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .order("id")
        .range((page - 1) * 25, page * 25 - 1);
      if (error) throw error;
      if (request !== version.current) return;
      setUserId(user.id);
      setTotal(count ?? 0);
      setFailed(false);
      setOrders((data as Order[]) ?? []);
      setLoading(false);
    } catch {
      if (request === version.current) setFailed(true);
    } finally {
      if (request === version.current) setLoading(false);
    }
  }, [page, supabase]);
  const invalidate = useCallback(() => {
    version.current++;
  }, []);
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) void loadOrders();
    });
    return () => {
      active = false;
      invalidate();
    };
  }, [loadOrders, invalidate]);
  const connection = useRealtimeRefresh(
    "client-orders",
    [{ table: "orders", filter: `user_id=eq.${userId}` }],
    loadOrders,
    Boolean(userId),
  );

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-corporate-green" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-bold uppercase tracking-wider text-corporate-green">
            {copy.title}
          </p>
          <h1 className="mt-1 text-3xl font-black">{copy.heading}</h1>
          <p className="mt-2 text-muted-foreground">
            {copy.description}
          </p>
        </div>
        <Link
          href="/services"
          className="rounded-full bg-corporate-green px-5 py-3 text-sm font-black text-white shadow-sm"
        >
          {copy.browse}
        </Link>
      </header>
      <p role="status" className="text-xs text-muted-foreground">
        {t[connection]}
      </p>
      {failed && (
        <p role="alert" className="text-red-600 dark:text-red-300">
          {t.failed}
        </p>
      )}
      <div className="flex items-center gap-4">
        <button
          disabled={page === 1}
          onClick={() => setPage(page - 1)}
          className="min-h-11 text-sm disabled:opacity-40"
        >
          {t.previous}
        </button>
        <span>
          {page} / {Math.max(1, Math.ceil(total / 25))}
        </span>
        <button
          disabled={page * 25 >= total}
          onClick={() => setPage(page + 1)}
          className="min-h-11 text-sm disabled:opacity-40"
        >
          {t.next}
        </button>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-[2rem] border border-border/60 bg-white p-12 text-center shadow-sm dark:bg-[#1D2027]">
          <Package className="mx-auto h-12 w-12 text-muted-foreground/40" />
          <h2 className="mt-4 text-2xl font-black">{copy.empty}</h2>
          <p className="mx-auto mt-2 max-w-md text-muted-foreground">
            {copy.emptyDescription}
          </p>
          <Link
            href="/services"
            className="mt-6 inline-flex rounded-full bg-corporate-green px-6 py-3 font-bold text-white"
          >
            {copy.start}
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => {
            const service = order.service_slug
              ? getServiceBySlug(order.service_slug)
              : null;
            const image = service?.image;

            return (
              <article
                key={order.id}
                className="overflow-hidden rounded-[2rem] border border-border/60 bg-white shadow-sm dark:bg-[#1D2027]"
              >
                <div className="grid gap-0 lg:grid-cols-[260px_1fr]">
                  <div className="relative min-h-56 bg-muted">
                    {image ? (
                      <img
                        src={image}
                        alt={order.service_title ?? copy.serviceOrder}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full min-h-56 items-center justify-center">
                        <Package className="h-12 w-12 text-muted-foreground/40" />
                      </div>
                    )}
                    <div className="absolute start-4 top-4 rounded-full bg-black/60 px-3 py-1 text-xs font-bold text-white backdrop-blur">
                      {copy[order.service_type as "online" | "offline" | "rental"] ?? order.service_type ?? copy.online}
                    </div>
                  </div>

                  <div className="p-6">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                          {copy.order} <bdi dir="ltr">{order.order_reference ?? order.id.slice(0, 8).toUpperCase()}</bdi>
                        </p>
                        <h2 className="mt-1 text-2xl font-black">
                          {order.service_title ??
                            service?.title ??
                            "Service order"}
                        </h2>
                        <p className="mt-2 text-sm text-muted-foreground">
                          {formatLocaleDate(language, order.created_at, { year: "numeric", month: "long", day: "numeric" })}
                          {order.country
                            ? ` • ${order.country}${order.city ? `, ${order.city}` : ""}`
                            : ""}
                        </p>
                      </div>
                      <span
                        className={`inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-xs font-black ${statusStyle(order.status)}`}
                      >
                        {statusIcon(order.status)}
                        {localizedOrderStatus(order.status, language)}
                      </span>
                    </div>

                    <div className="mt-6 grid gap-3 sm:grid-cols-3">
                      <div className="rounded-2xl bg-muted/60 p-4">
                        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                          {order.payment_method === "bank_transfer" ? (
                            <CreditCard className="h-4 w-4" />
                          ) : (
                            <Banknote className="h-4 w-4" />
                          )}
                          {copy.payment}
                        </div>
                        <p className="mt-2 font-black">
                          {order.payment_method === "bank_transfer"
                            ? copy.transfer
                            : copy.cash}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {copy.paymentStatus[order.payment_status as keyof typeof copy.paymentStatus] ?? order.payment_status?.replaceAll("_", " ") ?? copy.pendingPayment}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-muted/60 p-4">
                        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                          <FileText className="h-4 w-4" />
                          {t.updated}
                        </div>
                        <time
                          dateTime={order.updated_at}
                          className="mt-2 block text-sm font-bold"
                        >
                          {new Date(order.updated_at).toLocaleString(language)}
                        </time>
                      </div>
                      <div className="rounded-2xl bg-muted/60 p-4">
                        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                          <MessageSquare className="h-4 w-4" />
                          {copy.support}
                        </div>
                        <p className="mt-2 font-black">
                          {order.messages?.[0]?.count ?? 0} {t.message}
                        </p>
                        <Link
                          href={`/dashboard/messages?order=${order.id}`}
                          className="text-xs font-bold text-corporate-green"
                        >
                          {t.conversations}
                        </Link>
                      </div>
                    </div>

                    <OrderHistory order={order.id} />

                    {order.requirements && (
                      <details className="mt-5 rounded-2xl border border-border/60 p-4">
                        <summary className="cursor-pointer font-bold">
                          {copy.brief}
                        </summary>
                        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                          {order.requirements}
                        </p>
                      </details>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
