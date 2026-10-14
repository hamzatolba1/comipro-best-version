"use client";

import { createClient } from "@/lib/supabase/client";
import { orderStatusLabels, type OrderStatus } from "@/lib/orders/status";
import { getServiceBySlug } from "@/lib/services/catalog";
import { AlertCircle, Banknote, CheckCircle2, Clock, CreditCard, FileText, Loader2, MessageSquare, Package, XCircle } from "lucide-react";
import Link from "next/link";
import React, { useEffect, useMemo, useState } from "react";

type Order = {
    id: string;
    order_reference: string | null;
    status: OrderStatus;
    created_at: string;
    service_slug: string | null;
    service_title: string | null;
    service_type: string | null;
    country: string | null;
    city: string | null;
    requirements: string | null;
    payment_method: "cash" | "bank_transfer" | null;
    payment_status: string | null;
    payment_proof_url: string | null;
    messages: { id: string }[];
};

const timeline: { key: OrderStatus; label: string }[] = [
    { key: "submitted", label: "Submitted" },
    { key: "under_review", label: "Reviewing" },
    { key: "quote_sent", label: "Quote" },
    { key: "awaiting_payment", label: "Payment" },
    { key: "in_progress", label: "In Progress" },
    { key: "client_review", label: "Review" },
    { key: "completed", label: "Completed" },
];

function statusStyle(status: OrderStatus) {
    if (["cancelled", "refunded", "payment_rejected", "quote_rejected"].includes(status)) {
        return "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-200";
    }
    if (["completed", "payment_approved"].includes(status)) {
        return "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200";
    }
    if (["in_progress", "scheduled", "client_review", "revision_requested"].includes(status)) {
        return "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-200";
    }
    if (["quote_sent", "quote_prepared", "quote_accepted", "awaiting_payment", "payment_under_review"].includes(status)) {
        return "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-200";
    }
    return "bg-yellow-100 text-yellow-800 dark:bg-yellow-500/15 dark:text-yellow-200";
}

function statusIcon(status: OrderStatus) {
    if (status === "cancelled") return <XCircle className="h-4 w-4" />;
    if (status === "completed" || status === "payment_approved") return <CheckCircle2 className="h-4 w-4" />;
    if (status === "submitted" || status === "under_review" || status === "information_required") return <AlertCircle className="h-4 w-4" />;
    return <Clock className="h-4 w-4" />;
}

export default function OrdersTrackingPage() {
    const supabase = useMemo(() => createClient(), []);
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadOrders() {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                setLoading(false);
                return;
            }

            const { data } = await supabase
                .from("orders")
                .select("id, order_reference, status, created_at, service_slug, service_title, service_type, country, city, requirements, payment_method, payment_status, payment_proof_url, messages(id)")
                .eq("user_id", user.id)
                .order("created_at", { ascending: false });

            setOrders((data as Order[]) ?? []);
            setLoading(false);
        }

        loadOrders();
    }, [supabase]);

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
                    <p className="text-sm font-bold uppercase tracking-wider text-corporate-green">Orders</p>
                    <h1 className="mt-1 text-3xl font-black">Track every request</h1>
                    <p className="mt-2 text-muted-foreground">Review status, payment, messages, and delivery progress.</p>
                </div>
                <Link href="/services" className="rounded-full bg-corporate-green px-5 py-3 text-sm font-black text-white shadow-sm">Browse services</Link>
            </header>

            {orders.length === 0 ? (
                <div className="rounded-[2rem] border border-border/60 bg-white p-12 text-center shadow-sm dark:bg-[#1D2027]">
                    <Package className="mx-auto h-12 w-12 text-muted-foreground/40" />
                    <h2 className="mt-4 text-2xl font-black">No orders yet</h2>
                    <p className="mx-auto mt-2 max-w-md text-muted-foreground">Choose any online or offline service, submit a brief, and your timeline will appear here.</p>
                    <Link href="/services" className="mt-6 inline-flex rounded-full bg-corporate-green px-6 py-3 font-bold text-white">Start an order</Link>
                </div>
            ) : (
                <div className="space-y-6">
                    {orders.map((order) => {
                        const service = order.service_slug ? getServiceBySlug(order.service_slug) : null;
                        const image = service?.image;
                        const currentIndex = order.status === "cancelled" ? -1 : timeline.findIndex((item) => item.key === order.status);

                        return (
                            <article key={order.id} className="overflow-hidden rounded-[2rem] border border-border/60 bg-white shadow-sm dark:bg-[#1D2027]">
                                <div className="grid gap-0 lg:grid-cols-[260px_1fr]">
                                    <div className="relative min-h-56 bg-muted">
                                        {image ? (
                                            <img src={image} alt={order.service_title ?? "Service"} className="h-full w-full object-cover" />
                                        ) : (
                                            <div className="flex h-full min-h-56 items-center justify-center">
                                                <Package className="h-12 w-12 text-muted-foreground/40" />
                                            </div>
                                        )}
                                        <div className="absolute left-4 top-4 rounded-full bg-black/60 px-3 py-1 text-xs font-bold text-white backdrop-blur">
                                            {order.service_type ?? "online"}
                                        </div>
                                    </div>

                                    <div className="p-6">
                                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                                            <div>
                                                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Order #{order.order_reference ?? order.id.slice(0, 8).toUpperCase()}</p>
                                                <h2 className="mt-1 text-2xl font-black">{order.service_title ?? service?.title ?? "Service order"}</h2>
                                                <p className="mt-2 text-sm text-muted-foreground">
                                                    {new Date(order.created_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
                                                    {order.country ? ` • ${order.country}${order.city ? `, ${order.city}` : ""}` : ""}
                                                </p>
                                            </div>
                                            <span className={`inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-xs font-black ${statusStyle(order.status)}`}>
                                                {statusIcon(order.status)}
                                                {orderStatusLabels[order.status] ?? order.status.replace("_", " ")}
                                            </span>
                                        </div>

                                        <div className="mt-6 grid gap-3 sm:grid-cols-3">
                                            <div className="rounded-2xl bg-muted/60 p-4">
                                                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                                    {order.payment_method === "bank_transfer" ? <CreditCard className="h-4 w-4" /> : <Banknote className="h-4 w-4" />}
                                                    Payment
                                                </div>
                                                <p className="mt-2 font-black">{order.payment_method === "bank_transfer" ? "Bank Transfer" : "Cash"}</p>
                                                <p className="text-xs text-muted-foreground">{order.payment_status?.replaceAll("_", " ") ?? "pending"}</p>
                                            </div>
                                            <div className="rounded-2xl bg-muted/60 p-4">
                                                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                                    <FileText className="h-4 w-4" />
                                                    Invoice
                                                </div>
                                                <p className="mt-2 font-black">Pending quote</p>
                                                <p className="text-xs text-muted-foreground">Generated after review</p>
                                            </div>
                                            <div className="rounded-2xl bg-muted/60 p-4">
                                                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                                    <MessageSquare className="h-4 w-4" />
                                                    Support
                                                </div>
                                                <p className="mt-2 font-black">{order.messages?.length ?? 0} messages</p>
                                                <Link href="/dashboard/messages" className="text-xs font-bold text-corporate-green">Open chat</Link>
                                            </div>
                                        </div>

                                        <div className="mt-6 overflow-x-auto pb-2">
                                            <div className="flex min-w-[720px] items-center gap-2">
                                                {timeline.map((item, index) => {
                                                    const done = currentIndex >= index;
                                                    return (
                                                        <div key={item.key} className="flex flex-1 items-center gap-2">
                                                            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-black ${done ? "bg-corporate-green text-white" : "bg-muted text-muted-foreground"}`}>
                                                                {index + 1}
                                                            </div>
                                                            <div className="min-w-0">
                                                                <p className={`text-xs font-black ${done ? "text-foreground" : "text-muted-foreground"}`}>{item.label}</p>
                                                            </div>
                                                            {index < timeline.length - 1 && <div className={`h-1 flex-1 rounded-full ${currentIndex > index ? "bg-corporate-green" : "bg-muted"}`} />}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        {order.requirements && (
                                            <details className="mt-5 rounded-2xl border border-border/60 p-4">
                                                <summary className="cursor-pointer font-bold">View submitted brief</summary>
                                                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{order.requirements}</p>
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
