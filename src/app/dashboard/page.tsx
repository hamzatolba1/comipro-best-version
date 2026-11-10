"use client";

import { createClient } from "@/lib/supabase/client";
import { Package, Clock, CheckCircle2, FileText, ArrowUpRight, LogOut, PlusCircle, UserCircle, LockKeyhole } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useMemo, useState } from "react";
import { useLanguage } from "@/i18n/language-context";
import { dashboardText } from "@/i18n/dashboard";
import { authText } from "@/i18n/auth";

// ----- Types -----
type Order = {
    id: string;
    status: string;
    created_at: string;
    services: ServiceSummary | ServiceSummary[] | null;
};

type ServiceSummary = {
    title: string | null;
    image_url: string | null;
};

type UserService = {
    id: string;
    title: string;
    price: number;
    category: string | null;
};

type Stats = {
    total: number;
    inProgress: number;
    completed: number;
    unread: number;
};

// ----- Skeleton Loader -----
function Skeleton({ className }: { className?: string }) {
    return (
        <div className={`animate-pulse bg-zinc-200 dark:bg-zinc-700 rounded-xl ${className ?? ""}`} />
    );
}

function StatsSkeleton() {
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
                <div key={i} className="bg-white dark:bg-[#1D2027] p-6 rounded-3xl border border-border/40 shadow-sm">
                    <Skeleton className="w-12 h-12 mb-4" />
                    <Skeleton className="w-16 h-8 mb-2" />
                    <Skeleton className="w-24 h-4" />
                </div>
            ))}
        </div>
    );
}

function OrdersSkeleton() {
    return (
        <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
                <div key={i} className="flex items-center gap-4 p-4 rounded-xl border border-border/40">
                    <Skeleton className="w-16 h-16 flex-shrink-0" />
                    <div className="flex-1 space-y-2">
                        <Skeleton className="w-48 h-4" />
                        <Skeleton className="w-32 h-3" />
                    </div>
                    <Skeleton className="w-24 h-7 rounded-full" />
                </div>
            ))}
        </div>
    );
}

// ----- Status badge -----
function StatusBadge({ status, language }: { status: string; language: "en" | "fr" | "ar" }) {
    const config: Record<string, string> = {
        pending: "bg-yellow-100 text-yellow-700 dark:bg-yellow-500/20 dark:text-yellow-300",
        in_progress: "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",
        completed: "bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-300",
        cancelled: "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300",
    };
    const labels = dashboardText[language].statuses;
    return (
        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${config[status] ?? config.pending}`}>
            {labels[status as keyof typeof labels] ?? status}
        </span>
    );
}

// ----- Main Component -----
export default function DashboardOverview() {
    const supabase = useMemo(() => createClient(), []);
    const router = useRouter();
    const { language } = useLanguage();
    const t = dashboardText[language];
    const dateLocale = language === "fr" ? "fr-FR" : language === "ar" ? "ar" : "en-US";
    const [userName, setUserName] = useState<string>("");
    const [userServices, setUserServices] = useState<UserService[]>([]);
    const [stats, setStats] = useState<Stats | null>(null);
    const [orders, setOrders] = useState<Order[] | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadData() {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            // Get user name from profile table or metadata fallback
            const { data: profile } = await supabase
                .from("profiles")
                .select("full_name")
                .eq("id", user.id)
                .single();

            setUserName(
                profile?.full_name ||
                (user.user_metadata?.full_name as string) ||
                (user.user_metadata?.name as string) ||
                user.email?.split("@")[0] ||
                "User"
            );

            // Fetch user services
            const { data: userServicesList } = await supabase
                .from("services")
                .select("*")
                .eq("user_id", user.id)
                .order("created_at", { ascending: false })
                .limit(5);

            setUserServices((userServicesList ?? []) as UserService[]);

            // Total orders
            const { count: total } = await supabase
                .from("orders")
                .select("*", { count: "exact", head: true })
                .eq("user_id", user.id);

            // In Progress
            const { count: inProgress } = await supabase
                .from("orders")
                .select("*", { count: "exact", head: true })
                .eq("user_id", user.id)
                .eq("status", "in_progress");

            // Completed
            const { count: completed } = await supabase
                .from("orders")
                .select("*", { count: "exact", head: true })
                .eq("user_id", user.id)
                .eq("status", "completed");

            // Unread messages (for orders belonging to this user)
            const { data: userOrders } = await supabase
                .from("orders")
                .select("id")
                .eq("user_id", user.id);

            const orderIds = (userOrders ?? []).map((o) => o.id);
            let unread = 0;
            if (orderIds.length > 0) {
                const { count } = await supabase
                    .from("messages")
                    .select("*", { count: "exact", head: true })
                    .in("order_id", orderIds)
                    .eq("read", false)
                    .neq("sender_id", user.id);
                unread = count ?? 0;
            }

            setStats({
                total: total ?? 0,
                inProgress: inProgress ?? 0,
                completed: completed ?? 0,
                unread,
            });

            // Last 5 orders with service details
            const { data: recentOrders } = await supabase
                .from("orders")
                .select("id, status, created_at, services(title, image_url)")
                .eq("user_id", user.id)
                .order("created_at", { ascending: false })
                .limit(5);

            setOrders((recentOrders as Order[]) ?? []);
            setLoading(false);
        }

        loadData();
    }, [supabase]);

    const handleLogout = async () => {
        await supabase.auth.signOut();
        router.push("/login");
    };

    return (
        <div className="space-y-8">
            <header className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                    {loading ? (
                        <>
                            <Skeleton className="w-64 h-9 mb-2" />
                            <Skeleton className="w-80 h-5" />
                        </>
                    ) : (
                        <>
                            <h1 className="mb-2 text-3xl font-bold">{t.welcome(userName)} 👋</h1>
                            <p className="text-muted-foreground">{t.overview}</p>
                        </>
                    )}
                </div>
                {!loading && (
                    <div className="flex flex-wrap items-center gap-3">
                        <Link href="/dashboard/profile" className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-[#1D2027] border border-border/40 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 rounded-xl text-sm font-semibold transition-all">
                            <UserCircle className="w-4 h-4" /> {t.editProfile}
                        </Link>
                        <Link href="/forgot-password" className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-[#1D2027] border border-border/40 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 rounded-xl text-sm font-semibold transition-all">
                            <LockKeyhole className="w-4 h-4" /> {authText[language].forgot}
                        </Link>
                        <Link href="/dashboard/services/create" className="flex items-center gap-2 px-4 py-2 bg-corporate-green hover:bg-corporate-green-hover text-white rounded-xl text-sm font-semibold transition-all">
                            <PlusCircle className="w-4 h-4" /> {t.newService}
                        </Link>
                        <button aria-label={t.logout} onClick={handleLogout} className="flex items-center gap-2 px-4 py-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl text-sm font-semibold transition-all">
                            <LogOut className="w-4 h-4" />
                        </button>
                    </div>
                )}
            </header>

            {/* Stats Grid */}
            {loading ? (
                <StatsSkeleton />
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="bg-white dark:bg-[#1D2027] p-6 rounded-3xl border border-border/40 shadow-sm flex flex-col hover:shadow-md transition-shadow">
                        <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center text-blue-500 mb-4">
                            <Package className="w-6 h-6" />
                        </div>
                        <div className="mt-auto">
                            <h3 className="text-3xl font-bold">{stats?.total ?? 0}</h3>
                            <p className="text-sm text-muted-foreground font-medium mt-1">{t.totalOrders}</p>
                        </div>
                    </div>

                    <div className="bg-white dark:bg-[#1D2027] p-6 rounded-3xl border border-border/40 shadow-sm flex flex-col hover:shadow-md transition-shadow">
                        <div className="w-12 h-12 rounded-xl bg-yellow-50 dark:bg-yellow-500/10 flex items-center justify-center text-yellow-500 mb-4">
                            <Clock className="w-6 h-6" />
                        </div>
                        <div className="mt-auto">
                            <h3 className="text-3xl font-bold">{stats?.inProgress ?? 0}</h3>
                            <p className="text-sm text-muted-foreground font-medium mt-1">{t.inProgress}</p>
                        </div>
                    </div>

                    <div className="bg-white dark:bg-[#1D2027] p-6 rounded-3xl border border-border/40 shadow-sm flex flex-col hover:shadow-md transition-shadow">
                        <div className="w-12 h-12 rounded-xl bg-green-50 dark:bg-green-500/10 flex items-center justify-center text-green-500 mb-4">
                            <CheckCircle2 className="w-6 h-6" />
                        </div>
                        <div className="mt-auto">
                            <h3 className="text-3xl font-bold">{stats?.completed ?? 0}</h3>
                            <p className="text-sm text-muted-foreground font-medium mt-1">{t.completed}</p>
                        </div>
                    </div>

                    <div className="bg-white dark:bg-[#1D2027] p-6 rounded-3xl border border-border/40 shadow-sm flex flex-col hover:shadow-md transition-shadow">
                        <div className="w-12 h-12 rounded-xl bg-purple-50 dark:bg-purple-500/10 flex items-center justify-center text-purple-500 mb-4">
                            <FileText className="w-6 h-6" />
                        </div>
                        <div className="mt-auto">
                            <h3 className="text-3xl font-bold">{stats?.unread ?? 0}</h3>
                            <p className="text-sm text-muted-foreground font-medium mt-1">{t.unreadMessages}</p>
                        </div>
                    </div>
                </div>
            )}

            {/* Recent Orders */}
            <div className="bg-white dark:bg-[#1D2027] p-8 rounded-3xl border border-border/40 shadow-sm">
                <div className="flex items-center justify-between mb-8">
                    <h2 className="text-xl font-bold">{t.recentOrders}</h2>
                    <Link href="/dashboard/orders" className="text-sm font-semibold text-corporate-green hover:underline inline-flex items-center gap-1">
                        {t.viewAll} <ArrowUpRight className={`w-4 h-4 ${language === "ar" ? "rotate-180" : ""}`} />
                    </Link>
                </div>

                {loading ? (
                    <OrdersSkeleton />
                ) : orders && orders.length > 0 ? (
                    <div className="space-y-4">
                        {orders.map((order) => {
                            const service = Array.isArray(order.services) ? order.services[0] : order.services;
                            return (
                                <div key={order.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border border-border/40 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                                    <div className="flex items-center gap-4">
                                        {service?.image_url ? (
                                            <img
                                                src={service.image_url}
                                                alt={service.title ?? t.servicesLabel}
                                                className="w-16 h-16 rounded-lg object-cover flex-shrink-0"
                                            />
                                        ) : (
                                            <div className="w-16 h-16 rounded-lg bg-muted flex-shrink-0" />
                                        )}
                                        <div>
                                            <h4 className="font-bold text-sm">{service?.title ?? t.servicesLabel}</h4>
                                            <p className="text-xs text-muted-foreground mt-1">
                                                {t.orderedOn(new Date(order.created_at).toLocaleDateString(dateLocale, {
                                                    year: "numeric",
                                                    month: "long",
                                                    day: "numeric",
                                                }))}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="mt-4 sm:mt-0 flex items-center justify-between sm:justify-end gap-4">
                                        <StatusBadge status={order.status} language={language} />
                                        <Link href="/dashboard/orders" className="p-2 hover:bg-black/5 dark:hover:bg-white/5 rounded-lg transition-colors">
                                            <ArrowUpRight className="w-4 h-4 text-muted-foreground" />
                                        </Link>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="text-center py-12">
                        <Package className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
                        <p className="text-muted-foreground font-medium">{t.noOrders}</p>
                        <p className="mb-6 text-sm text-muted-foreground/70">{t.firstOrder}</p>
                        <Link
                            href="/services"
                            className="inline-flex items-center gap-2 px-6 py-3 bg-corporate-green hover:bg-corporate-green-hover text-white rounded-xl font-semibold transition-all"
                        >
                            {t.browseServices} <ArrowUpRight className={`w-4 h-4 ${language === "ar" ? "rotate-180" : ""}`} />
                        </Link>
                    </div>
                )}
            </div>

            {/* My Services Section */}
            <div className="bg-white dark:bg-[#1D2027] p-8 rounded-3xl border border-border/40 shadow-sm">
                <div className="flex items-center justify-between mb-8">
                    <h2 className="text-xl font-bold">{t.myServices}</h2>
                    <Link href="/dashboard/services" className="text-sm font-semibold text-corporate-green hover:underline inline-flex items-center gap-1">
                        {t.viewAll} <ArrowUpRight className={`w-4 h-4 ${language === "ar" ? "rotate-180" : ""}`} />
                    </Link>
                </div>

                {loading ? (
                    <OrdersSkeleton />
                ) : userServices && userServices.length > 0 ? (
                    <div className="space-y-4">
                        {userServices.map((service) => (
                            <div key={service.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border border-border/40 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                                <div>
                                    <h4 className="font-bold text-sm">{service.title}</h4>
                                    <p className="text-xs text-muted-foreground mt-1 text-corporate-green font-semibold">
                                        ${service.price} • {service.category}
                                    </p>
                                </div>
                                <div className="mt-4 sm:mt-0 flex items-center justify-between sm:justify-end gap-4">
                                    <Link href="/dashboard/services" className="px-4 py-2 bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors">
                                        {t.manage}
                                    </Link>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-12">
                        <Package className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
                        <p className="text-muted-foreground font-medium">{t.noServices}</p>
                        <p className="mb-6 text-sm text-muted-foreground/70">{t.firstService}</p>
                        <Link
                            href="/dashboard/services/create"
                            className="inline-flex items-center gap-2 px-6 py-3 bg-corporate-green hover:bg-corporate-green-hover text-white rounded-xl font-semibold transition-all"
                        >
                            {t.createService} <ArrowUpRight className={`w-4 h-4 ${language === "ar" ? "rotate-180" : ""}`} />
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );
}
