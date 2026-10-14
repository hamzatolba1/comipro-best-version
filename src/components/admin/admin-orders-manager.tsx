"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { orderStatusLabels, orderStatuses } from "@/lib/orders/status";
import { cn } from "@/lib/utils";
import { Loader2, MessageSquare, PackageCheck } from "lucide-react";
import React from "react";
import { toast } from "sonner";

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

export function AdminOrdersManager({ initialOrders }: { initialOrders: AdminOrder[] }) {
  const [orders, setOrders] = React.useState(initialOrders);
  const [savingId, setSavingId] = React.useState<string | null>(null);

  const updateStatus = async (orderId: string, status: string) => {
    setSavingId(orderId);
    const response = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, status, note: `Admin changed status to ${status}.` }),
    });
    const body = await response.json();
    setSavingId(null);

    if (!response.ok) {
      toast.error(body.error ?? "Could not update order.");
      return;
    }

    setOrders((current) => current.map((order) => (order.id === orderId ? { ...order, status: body.order.status } : order)));
    toast.success("Order status updated.");
  };

  if (orders.length === 0) {
    return (
      <Card className="border-white/10 bg-white/[0.04] text-white">
        <CardBody className="text-center">
          <PackageCheck className="mx-auto h-10 w-10 text-white/30" />
          <h2 className="mt-4 text-xl font-black">No orders yet</h2>
          <p className="mt-2 text-sm text-white/55">New client orders will appear here instantly after submission.</p>
        </CardBody>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {orders.map((order) => (
        <article key={order.id} className="rounded-[1.5rem] border border-white/10 bg-white/[0.04] p-5 text-white shadow-xl shadow-black/10">
          <div className="grid gap-5 lg:grid-cols-[1fr_260px] lg:items-start">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="border-emerald-400/20 bg-emerald-400/10 text-emerald-300">{order.service_type ?? "online"}</Badge>
                <Badge className="border-white/10 bg-white/10 text-white/70">{order.payment_method ?? "cash"}</Badge>
                <Badge className="border-white/10 bg-white/10 text-white/70">{order.payment_status ?? "pending"}</Badge>
              </div>
              <h2 className="mt-3 text-xl font-black">{order.service_title ?? "Service order"}</h2>
              <p className="mt-1 text-xs text-white/45">
                #{order.order_reference ?? order.id.slice(0, 8).toUpperCase()} / {new Date(order.created_at).toLocaleString()}
                {order.country ? ` / ${order.country}${order.city ? `, ${order.city}` : ""}` : ""}
              </p>
              {order.requirements ? <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-white/60">{order.requirements}</p> : null}
            </div>

            <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
              <label className="text-xs font-black uppercase tracking-[0.18em] text-white/45">Status</label>
              <div className="mt-3 flex gap-2">
                <select
                  value={order.status}
                  onChange={(event) => updateStatus(order.id, event.target.value)}
                  disabled={savingId === order.id}
                  className={cn("h-11 min-w-0 flex-1 rounded-xl border border-white/10 bg-black/30 px-3 text-sm font-bold outline-none", savingId === order.id && "opacity-60")}
                >
                  {orderStatuses.map((status) => (
                    <option key={status} value={status} className="bg-[#111214]">
                      {orderStatusLabels[status]}
                    </option>
                  ))}
                </select>
                <Button variant="secondary" className="h-11 w-11 rounded-xl px-0" disabled>
                  {savingId === order.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageSquare className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
