import { Card, CardBody } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { Activity, Bell, PackageCheck, TrendingUp, Users, Wrench } from "lucide-react";

type CountFilter = {
  equals?: { column: string; value: string | boolean }[];
  includes?: { column: string; values: string[] }[];
};

async function safeCount(table: string, filter?: CountFilter) {
  const supabase = await createClient();
  let query = supabase.from(table).select("*", { count: "exact", head: true });
  filter?.equals?.forEach(({ column, value }) => {
    query = query.eq(column, value);
  });
  filter?.includes?.forEach(({ column, values }) => {
    query = query.in(column, values);
  });
  const { count } = await query;
  return count ?? 0;
}

export default async function AdminOverviewPage() {
  const [orders, users, services, unreadNotifications, activeOrders] = await Promise.all([
    safeCount("orders"),
    safeCount("profiles"),
    safeCount("service_catalog"),
    safeCount("notifications", { equals: [{ column: "audience", value: "admin" }, { column: "read", value: false }] }),
    safeCount("orders", { includes: [{ column: "status", values: ["under_review", "quote_accepted", "in_progress"] }] }),
  ]);

  const stats = [
    { label: "Total orders", value: orders, icon: PackageCheck, tone: "text-emerald-300" },
    { label: "Active users", value: users, icon: Users, tone: "text-blue-300" },
    { label: "Dynamic services", value: services, icon: Wrench, tone: "text-yellow-200" },
    { label: "Unread alerts", value: unreadNotifications, icon: Bell, tone: "text-red-200" },
  ];

  return (
    <div className="space-y-6 text-white">
      <section className="overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.04] p-6 shadow-2xl shadow-black/20 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.22em] text-emerald-300">Enterprise Control</p>
            <h1 className="mt-3 max-w-4xl text-3xl font-black tracking-tight sm:text-5xl">Operate Comipro from one premium admin system.</h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/60">
              Manage orders, services, users, notifications, files, support, analytics, and platform operations from a role-protected dashboard.
            </p>
          </div>
          <div className="rounded-3xl border border-emerald-400/20 bg-emerald-400/10 p-5">
            <div className="flex items-center gap-3">
              <Activity className="h-5 w-5 text-emerald-300" />
              <span className="text-sm font-black text-emerald-200">Live platform state</span>
            </div>
            <p className="mt-3 text-3xl font-black">{activeOrders}</p>
            <p className="text-xs text-white/50">orders currently moving</p>
          </div>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="border-white/10 bg-white/[0.04] text-white">
              <CardBody>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-white/50">{stat.label}</p>
                    <p className="mt-2 text-3xl font-black">{stat.value}</p>
                  </div>
                  <Icon className={`h-8 w-8 ${stat.tone}`} />
                </div>
              </CardBody>
            </Card>
          );
        })}
      </div>

      <Card className="border-white/10 bg-white/[0.04] text-white">
        <CardBody>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-black">Platform health</h2>
              <p className="mt-1 text-sm text-white/55">Orders, notifications, service catalog, uploads, support tickets, email logs, and activity logs are defined in the database schema.</p>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-400/10 px-4 py-2 text-sm font-black text-emerald-300">
              <TrendingUp className="h-4 w-4" />
              Production foundation
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
