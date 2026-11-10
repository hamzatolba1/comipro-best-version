"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Bell, BriefcaseBusiness, CheckCircle2,
  CircleDollarSign, ClipboardList, ExternalLink, FileSearch, Gauge, MessageSquare,
  PackageCheck, Search, ShieldCheck, Users, Wrench,
} from "lucide-react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, Line, LineChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { useAuth } from "@/components/auth-provider";
import { Card, CardBody } from "@/components/ui/card";
import { isSafeRelativePath } from "@/lib/validation/shared";
import { dashboardRanges, type DashboardDateWindow } from "@/lib/admin/dashboard-range";
import type { DashboardActivity, DashboardMetricKey, DashboardSearchResult, DashboardSeriesPoint, DashboardSnapshot } from "@/lib/admin/dashboard";
import { adminDashboardText } from "@/i18n/admin-dashboard";
import { useLanguage } from "@/i18n/language-context";
import { cn } from "@/lib/utils";
import { localizedOrderStatus } from "@/i18n/operations";

type DashboardCopy = { [Key in keyof typeof adminDashboardText.en]: string };

const paymentStatusLabels = {
  en: { pending_cash: "Cash payment pending", awaiting_proof: "Payment proof awaited", paid: "Paid", failed: "Failed", refunded: "Refunded" },
  fr: { pending_cash: "Paiement en espèces en attente", awaiting_proof: "Justificatif attendu", paid: "Payé", failed: "Échec", refunded: "Remboursé" },
  ar: { pending_cash: "الدفع النقدي معلق", awaiting_proof: "بانتظار إثبات الدفع", paid: "مدفوع", failed: "فشل", refunded: "مسترد" },
} as const;

function localizedStatus(value: string, language: "en" | "fr" | "ar") {
  return value in paymentStatusLabels.en
    ? paymentStatusLabels[language][value as keyof typeof paymentStatusLabels.en]
    : localizedOrderStatus(value, language);
}

type Props = {
  window: DashboardDateWindow;
  search: string;
  snapshot: DashboardSnapshot;
  migrationRequired: boolean;
  failed: boolean;
};

function Trend({ current, previous, t }: { current: number | null; previous: number | null; t: DashboardCopy }) {
  if (current === null || previous === null) return <span className="text-xs text-white/40">{t.noComparison}</span>;
  if (previous === 0) return <span className="text-xs text-white/40">{current === 0 ? t.unchanged : t.noBaseline}</span>;
  const change = Math.round(((current - previous) / previous) * 100);
  if (change === 0) return <span className="text-xs text-white/45">{t.unchanged}</span>;
  const positive = change > 0;
  const Icon = positive ? ArrowUpRight : ArrowDownRight;
  return <span className={cn("inline-flex items-center gap-1 text-xs font-semibold", positive ? "text-emerald-300" : "text-rose-300")}><Icon className="size-3.5" />{Math.abs(change)}% {t.previousPeriod}</span>;
}

function MetricCard({ label, value, icon: Icon, tone, href, trend }: {
  label: string;
  value: number | null;
  icon: typeof Activity;
  tone: string;
  href: string;
  trend?: { current: number | null; previous: number | null };
}) {
  const { language } = useLanguage();
  const formatter = useMemo(() => new Intl.NumberFormat(language), [language]);
  const content = <Card className="h-full border-white/10 bg-[#191c22] text-white transition-colors hover:border-white/20">
    <CardBody className="flex min-h-[138px] flex-col justify-between gap-4 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="max-w-[15rem] text-sm font-medium leading-5 text-white/60">{label}</p>
        <span className={cn("inline-flex size-9 shrink-0 items-center justify-center rounded-md bg-white/[0.06]", tone)}><Icon className="size-[18px]" aria-hidden="true" /></span>
      </div>
      <div>
        <p className="text-3xl font-bold tabular-nums">{value === null ? "—" : formatter.format(value)}</p>
        {trend ? <div className="mt-2"><Trend current={trend.current} previous={trend.previous} t={adminDashboardText[language]} /></div> : null}
      </div>
    </CardBody>
  </Card>;
  return <Link href={href} className="block rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-emerald-400" aria-label={`${label}: ${value ?? "unavailable"}`}>{content}</Link>;
}

function ChartCard({ title, children, empty, emptyLabel, direction }: { title: string; children: React.ReactNode; empty: boolean; emptyLabel: string; direction: "ltr" | "rtl" }) {
  return <Card className="border-white/10 bg-[#191c22] text-white">
    <CardBody className="p-4 sm:p-5">
      <h3 className="text-base font-semibold">{title}</h3>
      {empty ? <p className="flex h-[250px] items-center justify-center text-sm text-white/45">{emptyLabel}</p> : <div role="img" aria-label={title} dir={direction} className="mt-4 h-[250px] w-full">{children}</div>}
    </CardBody>
  </Card>;
}

function DataTable({ title, rows, t }: { title: string; rows: DashboardSeriesPoint[]; t: DashboardCopy }) {
  return <details className="mt-3 rounded-md border border-white/10 px-3 py-2 text-sm">
    <summary className="cursor-pointer text-white/65">{title}</summary>
    <div className="mt-3 overflow-x-auto">
      <table className="w-full min-w-[440px] text-start">
        <thead><tr className="border-b border-white/10 text-white/50"><th className="py-2 pe-3 font-medium">{t.date}</th><th className="px-3 py-2 font-medium">{t.orders}</th><th className="px-3 py-2 font-medium">{t.customers}</th><th className="px-3 py-2 font-medium">{t.members}</th></tr></thead>
        <tbody>{rows.map((row) => <tr key={row.date} className="border-b border-white/[0.06]"><td className="py-2 pe-3">{row.date}</td><td className="px-3 py-2 tabular-nums">{row.orders}</td><td className="px-3 py-2 tabular-nums">{row.customers}</td><td className="px-3 py-2 tabular-nums">{row.members}</td></tr>)}</tbody>
      </table>
    </div>
  </details>;
}

function LocalizedLink({ href, children, icon: Icon }: { href: string; children: React.ReactNode; icon: typeof Activity }) {
  return <Link href={href} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-white/10 bg-white/[0.03] px-3 text-sm font-semibold text-white/80 transition-colors hover:border-emerald-400/30 hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"><Icon className="size-4 shrink-0 text-emerald-300" aria-hidden="true" /><span>{children}</span></Link>;
}

export function AdminDashboard({ window, search, snapshot, migrationRequired, failed }: Props) {
  const { language } = useLanguage();
  const auth = useAuth();
  const t = adminDashboardText[language];
  const metrics = snapshot.metrics;
  const formatter = useMemo(() => new Intl.NumberFormat(language), [language]);
  const dateFormatter = useMemo(() => new Intl.DateTimeFormat(language, { timeZone: "Africa/Casablanca", month: "short", day: "numeric" }), [language]);
  const tickDate = (value: string) => {
    const date = new Date(`${value}T12:00:00Z`);
    return dateFormatter.format(date);
  };
  const revenueMessage = t.revenueUnavailableDetail;
  const metric = (key: DashboardMetricKey) => metrics[key];
  const activity = (snapshot.activity ?? []).filter((item) => isSafeRelativePath(item.href, "/admin"));
  const results = (snapshot.search_results ?? []).filter((item) => isSafeRelativePath(item.href, "/admin"));
  const showMemberActions = auth.role === "super_admin" || auth.permissions.includes("members.read");
  const showRecruitmentActions = auth.permissions.includes("recruitment.read");
  const rangeLabels = {
    today: t.today, "7d": t.days7, "30d": t.days30, "90d": t.days90, year: t.year, custom: t.custom,
  };
  const safeSearchValue = search.slice(0, 100);

  const overviewMetrics = [
    { label: t.totalOrders, value: metric("orders_total"), icon: PackageCheck, tone: "text-emerald-300", href: "/admin/orders" },
    { label: t.periodOrders, value: metric("orders_period"), compare: "orders_previous" as const, icon: PackageCheck, tone: "text-emerald-300", href: "/admin/orders" },
    { label: t.activeOrders, value: metric("orders_active_period"), icon: Activity, tone: "text-amber-300", href: "/admin/orders" },
    { label: t.completedOrders, value: metric("orders_completed_period"), icon: CheckCircle2, tone: "text-emerald-300", href: "/admin/orders" },
    { label: t.cancelledOrders, value: metric("orders_cancelled_period"), icon: ClipboardList, tone: "text-rose-300", href: "/admin/orders" },
    { label: t.totalCustomers, value: metric("customers_total"), icon: Users, tone: "text-sky-300", href: "/admin/customers" },
    { label: t.activeCustomers, value: metric("customers_active"), icon: Users, tone: "text-sky-300", href: "/admin/customers" },
    { label: t.returningCustomers, value: metric("customers_returning"), icon: Users, tone: "text-violet-300", href: "/admin/customers" },
  ];
  const memberMetrics = [
    { label: t.totalMembers, value: metric("members_total"), icon: Users, tone: "text-sky-300", href: "/admin/recruitment?tab=members" },
    { label: t.activeMembers, value: metric("members_active"), icon: ShieldCheck, tone: "text-emerald-300", href: "/admin/recruitment?tab=members" },
    { label: t.pendingMembers, value: metric("members_pending"), icon: Activity, tone: "text-amber-300", href: "/admin/recruitment?tab=members" },
    { label: t.pendingMemberships, value: metric("membership_applications_pending"), icon: ClipboardList, tone: "text-amber-300", href: "/admin/recruitment?tab=portal" },
    { label: t.approvedMemberships, value: metric("membership_applications_approved"), icon: CheckCircle2, tone: "text-emerald-300", href: "/admin/recruitment?tab=portal" },
    { label: t.rejectedMemberships, value: metric("membership_applications_rejected"), icon: ClipboardList, tone: "text-rose-300", href: "/admin/recruitment?tab=portal" },
  ];
  const careerMetrics = [
    { label: t.totalCareerApplications, value: metric("career_applications_total"), icon: BriefcaseBusiness, tone: "text-sky-300", href: "/admin/recruitment/applications" },
    { label: t.pendingCareer, value: metric("career_applications_pending"), icon: Activity, tone: "text-amber-300", href: "/admin/recruitment/applications" },
    { label: t.acceptedCareer, value: metric("career_applications_accepted"), icon: CheckCircle2, tone: "text-emerald-300", href: "/admin/recruitment/applications" },
    { label: t.rejectedCareer, value: metric("career_applications_rejected"), icon: ClipboardList, tone: "text-rose-300", href: "/admin/recruitment/applications" },
  ];

  return <div className="space-y-7 text-white" dir={language === "ar" ? "rtl" : "ltr"}>
    <header className="flex flex-col gap-5 border-b border-white/10 pb-6 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-300">{t.eyebrow}</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{t.title}</h1>
        <p className="mt-2 text-sm leading-6 text-white/55">{t.description}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <LocalizedLink href="/admin/orders" icon={PackageCheck}>{t.manageOrders}</LocalizedLink>
        <LocalizedLink href="/admin/customers" icon={Users}>{t.manageCustomers}</LocalizedLink>
        {showMemberActions ? <LocalizedLink href="/admin/recruitment?tab=portal" icon={ShieldCheck}>{t.pendingApprovals}</LocalizedLink> : null}
        {showRecruitmentActions ? <LocalizedLink href="/admin/recruitment/applications" icon={BriefcaseBusiness}>{t.jobApplicationsAction}</LocalizedLink> : null}
        <Link href="/admin/notifications" aria-label={t.notificationAccess} className="relative inline-flex size-11 items-center justify-center rounded-md border border-white/10 bg-white/[0.03] text-white/75 hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400">
          <Bell className="size-[18px]" aria-hidden="true" />
          {metric("unread_admin_notifications") !== null && metric("unread_admin_notifications")! > 0 ? <span className="absolute -end-1 -top-1 min-w-5 rounded-full bg-rose-500 px-1 text-center text-[10px] font-bold leading-5 text-white">{formatter.format(metric("unread_admin_notifications")!)}</span> : null}
        </Link>
      </div>
    </header>

    {failed ? <p role="alert" className="rounded-md border border-rose-400/30 bg-rose-950/30 p-4 text-sm text-rose-100">{t.couldNotLoad}</p> : null}
    {migrationRequired ? <div role="status" className="rounded-md border border-amber-400/25 bg-amber-400/[0.07] p-4 text-sm leading-6 text-amber-100">{t.migrationRequired}</div> : null}

    <section aria-labelledby="dashboard-filters" className="space-y-3">
      <h2 id="dashboard-filters" className="text-sm font-semibold text-white/65">{t.dateRange}</h2>
      <form action="/admin" method="get" className="grid gap-3 rounded-lg border border-white/10 bg-[#15181e] p-3 sm:grid-cols-2 xl:grid-cols-[minmax(180px,1fr)_minmax(160px,1fr)_minmax(160px,1fr)_auto] xl:items-end">
        <input type="hidden" name="q" value={safeSearchValue} />
        <label className="grid gap-1.5 text-xs font-medium text-white/55">{t.dateRange}
          <select name="range" defaultValue={window.range} className="h-11 rounded-md border border-white/10 bg-[#101217] px-3 text-sm text-white">
            {dashboardRanges.map((range) => <option key={range} value={range}>{rangeLabels[range]}</option>)}
          </select>
        </label>
        <label className="grid gap-1.5 text-xs font-medium text-white/55">{t.from}<input type="date" name="from" defaultValue={window.fromDate} className="h-11 rounded-md border border-white/10 bg-[#101217] px-3 text-sm text-white" /></label>
        <label className="grid gap-1.5 text-xs font-medium text-white/55">{t.to}<input type="date" name="to" defaultValue={window.toDate} className="h-11 rounded-md border border-white/10 bg-[#101217] px-3 text-sm text-white" /></label>
        <button type="submit" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"><Gauge className="size-4" />{t.apply}</button>
      </form>
      <p className="text-xs text-white/40">{rangeLabels[window.range]} · {window.fromDate} – {window.toDate}</p>
    </section>

    <section aria-labelledby="search-results-title" className="space-y-3">
      <h2 id="search-results-title" className="text-base font-semibold">{t.searchLabel}</h2>
      <form action="/admin" method="get" className="flex flex-col gap-2 sm:flex-row">
        <input type="hidden" name="range" value={window.range} />
        <input type="hidden" name="from" value={window.fromDate} />
        <input type="hidden" name="to" value={window.toDate} />
        <label className="relative min-w-0 flex-1"><Search className="absolute start-3 top-3.5 size-4 text-white/40" aria-hidden="true" /><input name="q" defaultValue={safeSearchValue} maxLength={100} placeholder={t.search} aria-label={t.searchLabel} className="h-11 w-full rounded-md border border-white/10 bg-[#15181e] pe-3 ps-10 text-sm text-white placeholder:text-white/35" /></label>
        <button type="submit" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-white/10 px-4 text-sm font-semibold hover:bg-white/[0.06]"><FileSearch className="size-4" />{t.searchLabel}</button>
        {search ? <Link href={`/admin?range=${window.range}&from=${window.fromDate}&to=${window.toDate}`} className="inline-flex min-h-11 items-center justify-center rounded-md px-3 text-sm text-white/65 hover:bg-white/[0.05]">{t.clear}</Link> : null}
      </form>
      {search ? <Card className="border-white/10 bg-[#191c22] text-white"><CardBody className="p-2 sm:p-3">
        <p className="px-3 py-2 text-xs text-white/45">{t.searchResults} · “{search}”</p>
        {results.length ? <ul className="divide-y divide-white/[0.07]">{results.map((item, index) => <SearchRow key={`${item.kind}-${index}`} item={item} t={t} language={language} />)}</ul> : <p className="px-3 py-6 text-center text-sm text-white/45">{migrationRequired ? t.migrationRequired : t.noResults}</p>}
      </CardBody></Card> : null}
    </section>

    <section aria-labelledby="overview-title" className="space-y-3">
      <h2 id="overview-title" className="text-base font-semibold">{t.overview}</h2>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {overviewMetrics.map((item) => <MetricCard key={item.label} label={item.label} value={item.value} icon={item.icon} tone={item.tone} href={item.href} trend={"compare" in item && item.compare ? { current: item.value, previous: metric(item.compare) } : undefined} />)}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label={t.returningCustomers} value={metric("customers_returning")} icon={Users} tone="text-violet-300" href="/admin/customers" />
        <MetricCard label={t.newCustomers} value={metric("customers_period")} icon={Users} tone="text-sky-300" href="/admin/customers" trend={{ current: metric("customers_period"), previous: metric("customers_previous") }} />
        <MetricCard label={t.services} value={metric("services_enabled")} icon={Wrench} tone="text-amber-300" href="/admin/services" />
        <MetricCard label={t.membershipApplications} value={metric("membership_applications_period")} icon={ClipboardList} tone="text-violet-300" href="/admin/recruitment?tab=portal" trend={{ current: metric("membership_applications_period"), previous: metric("membership_applications_previous") }} />
      </div>
    </section>

    <section aria-labelledby="charts-title" className="space-y-3">
      <div className="flex items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-emerald-300">{t.analytics}</p><h2 id="charts-title" className="mt-1 text-base font-semibold">{rangeLabels[window.range]}</h2></div><span className="text-xs text-white/40">{window.fromDate} – {window.toDate}</span></div>
      <div className="grid gap-3 xl:grid-cols-2">
        <ChartCard title={t.dailyActivity} empty={!snapshot.daily.length} emptyLabel={t.noData} direction={language === "ar" ? "rtl" : "ltr"}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={snapshot.daily} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <defs><linearGradient id="ordersFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#34d399" stopOpacity={0.28} /><stop offset="100%" stopColor="#34d399" stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid stroke="#ffffff12" vertical={false} />
              <XAxis dataKey="date" tickFormatter={tickDate} tick={{ fill: "#9ca3af", fontSize: 11 }} tickLine={false} axisLine={false} minTickGap={24} />
              <YAxis tickFormatter={(value: number) => formatter.format(value)} tick={{ fill: "#9ca3af", fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip labelFormatter={(value) => tickDate(String(value))} formatter={(value) => formatter.format(Number(value))} contentStyle={{ background: "#171a20", border: "1px solid #ffffff20", borderRadius: 8, color: "#fff" }} />
              <Legend wrapperStyle={{ color: "#d1d5db", fontSize: 12 }} />
              <Area type="monotone" dataKey="orders" name={t.orders} stroke="#34d399" fill="url(#ordersFill)" strokeWidth={2} />
              <Line type="monotone" dataKey="customers" name={t.customers} stroke="#60a5fa" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title={t.peopleActivity} empty={!snapshot.daily.length} emptyLabel={t.noData} direction={language === "ar" ? "rtl" : "ltr"}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={snapshot.daily} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="#ffffff12" vertical={false} />
              <XAxis dataKey="date" tickFormatter={tickDate} tick={{ fill: "#9ca3af", fontSize: 11 }} tickLine={false} axisLine={false} minTickGap={24} />
              <YAxis tickFormatter={(value: number) => formatter.format(value)} tick={{ fill: "#9ca3af", fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip labelFormatter={(value) => tickDate(String(value))} formatter={(value) => formatter.format(Number(value))} contentStyle={{ background: "#171a20", border: "1px solid #ffffff20", borderRadius: 8, color: "#fff" }} />
              <Legend wrapperStyle={{ color: "#d1d5db", fontSize: 12 }} />
              <Line type="monotone" dataKey="members" name={t.members} stroke="#a78bfa" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
              <Line type="monotone" dataKey="membership_applications" name={t.membershipApps} stroke="#fbbf24" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
              <Line type="monotone" dataKey="career_applications" name={t.careerApps} stroke="#fb7185" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
      {snapshot.daily.length > 0 ? <DataTable title={t.openRecord} rows={snapshot.daily} t={t} /> : null}
      <ChartCard title={t.orderStatuses} empty={!snapshot.order_statuses.length} emptyLabel={t.noData} direction={language === "ar" ? "rtl" : "ltr"}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={snapshot.order_statuses} layout="vertical" margin={{ top: 4, right: 12, left: 8, bottom: 4 }}>
            <CartesianGrid stroke="#ffffff12" horizontal={false} />
            <XAxis type="number" allowDecimals={false} tickFormatter={(value: number) => formatter.format(value)} tick={{ fill: "#9ca3af", fontSize: 11 }} tickLine={false} axisLine={false} />
            <YAxis type="category" dataKey="status" width={150} tickFormatter={(value: string) => localizedOrderStatus(value, language)} tick={{ fill: "#d1d5db", fontSize: 11 }} tickLine={false} axisLine={false} />
            <Tooltip formatter={(value) => formatter.format(Number(value))} contentStyle={{ background: "#171a20", border: "1px solid #ffffff20", borderRadius: 8, color: "#fff" }} />
            <Bar dataKey="total" name={t.count} fill="#34d399" radius={[0, 4, 4, 0]} maxBarSize={24} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </section>

    <section aria-labelledby="membership-title" className="space-y-3">
      <h2 id="membership-title" className="text-base font-semibold">{t.membership}</h2>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {memberMetrics.map((item) => <MetricCard key={item.label} label={item.label} value={item.value} icon={item.icon} tone={item.tone} href={item.href} trend={item.label === t.totalMembers ? { current: metric("members_period"), previous: metric("members_previous") } : undefined} />)}
      </div>
    </section>

    <section aria-labelledby="recruitment-title" className="space-y-3">
      <h2 id="recruitment-title" className="text-base font-semibold">{t.recruitment}</h2>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {careerMetrics.map((item) => <MetricCard key={item.label} label={item.label} value={item.value} icon={item.icon} tone={item.tone} href={item.href} trend={item.label === t.totalCareerApplications ? { current: metric("career_applications_period"), previous: metric("career_applications_previous") } : undefined} />)}
      </div>
    </section>

    <section aria-labelledby="finance-title" className="space-y-3">
      <h2 id="finance-title" className="text-base font-semibold">{t.finance}</h2>
      <div className="grid gap-3 xl:grid-cols-[minmax(260px,0.8fr)_minmax(0,1.2fr)]">
        <Card className="border-amber-300/20 bg-[#191c22] text-white"><CardBody className="flex h-full flex-col gap-3 p-5">
          <div className="flex items-center gap-2 text-amber-200"><CircleDollarSign className="size-5" /><h3 className="font-semibold">{t.revenueUnavailable}</h3></div>
          <p className="text-sm leading-6 text-white/55">{revenueMessage}</p>
        </CardBody></Card>
        <Card className="border-white/10 bg-[#191c22] text-white"><CardBody className="p-5">
          <h3 className="font-semibold">{t.paymentStatuses}</h3>
          {snapshot.payment_statuses.length ? <div className="mt-3 divide-y divide-white/[0.07]">{snapshot.payment_statuses.map((item) => <div key={item.status} className="flex items-center justify-between gap-4 py-2.5 text-sm"><span className="text-white/65">{localizedStatus(item.status, language)}</span><span className="font-semibold tabular-nums">{formatter.format(item.total)}</span></div>)}</div> : <p className="mt-4 text-sm text-white/45">{t.noPayments}</p>}
        </CardBody></Card>
      </div>
    </section>

    <section className="grid gap-3 xl:grid-cols-[minmax(0,1.3fr)_minmax(300px,0.7fr)]">
      <Card className="border-white/10 bg-[#191c22] text-white"><CardBody className="p-5">
        <div className="flex items-center justify-between gap-3"><h2 className="text-base font-semibold">{t.activity}</h2><Link href="/admin/notifications" className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-emerald-300 hover:text-emerald-200">{t.viewAlerts}<ExternalLink className="size-4" aria-hidden="true" /></Link></div>
        {activity.length ? <ol className="mt-3 divide-y divide-white/[0.07]">{activity.map((item, index) => <ActivityRow key={`${item.kind}-${item.created_at}-${index}`} item={item} t={t} language={language} />)}</ol> : <p className="py-8 text-center text-sm text-white/45">{t.noActivity}</p>}
      </CardBody></Card>

      <Card className="border-white/10 bg-[#191c22] text-white"><CardBody className="p-5">
        <h2 className="text-base font-semibold">{t.quickActions}</h2>
        <div className="mt-3 grid gap-2">
          <QuickAction href="/admin/orders" icon={PackageCheck}>{t.manageOrders}</QuickAction>
          <QuickAction href="/admin/customers" icon={Users}>{t.manageCustomers}</QuickAction>
          {showMemberActions ? <QuickAction href="/admin/recruitment?tab=portal" icon={ShieldCheck}>{t.pendingApprovals}</QuickAction> : null}
          {showRecruitmentActions ? <QuickAction href="/admin/recruitment/applications" icon={BriefcaseBusiness}>{t.jobApplicationsAction}</QuickAction> : null}
          <QuickAction href="/admin/messages" icon={MessageSquare}>{t.openMessages}</QuickAction>
          <QuickAction href="/admin/notifications" icon={Bell}>{t.viewAlerts}</QuickAction>
        </div>
      </CardBody></Card>
    </section>

  </div>;
}

function ActivityRow({ item, t, language }: { item: DashboardActivity; t: DashboardCopy; language: "en" | "fr" | "ar" }) {
  const title = item.kind in t ? t[item.kind as keyof typeof t] : item.kind;
  const detail = item.detail && (item.kind === "payment" || item.kind === "order_update")
    ? localizedOrderStatus(item.detail, language)
    : item.detail;
  const date = new Intl.DateTimeFormat(language, { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Casablanca" }).format(new Date(item.created_at));
  return <li className="flex min-w-0 items-start gap-3 py-3">
    <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-md bg-emerald-400/10 text-emerald-300"><Activity className="size-4" aria-hidden="true" /></span>
    <div className="min-w-0 flex-1"><Link href={isSafeRelativePath(item.href, "/admin")} className="block truncate text-sm font-medium text-white hover:text-emerald-200">{item.title}</Link><p className="mt-0.5 text-xs text-white/50">{title}{detail ? ` · ${detail}` : ""}</p></div>
    <time dateTime={item.created_at} className="shrink-0 text-end text-[11px] text-white/40">{date}</time>
  </li>;
}

function SearchRow({ item, t, language }: { item: DashboardSearchResult; t: DashboardCopy; language: "en" | "fr" | "ar" }) {
  const kind = item.kind in t ? t[item.kind as keyof typeof t] : item.kind;
  const date = new Intl.DateTimeFormat(language, { dateStyle: "medium", timeZone: "Africa/Casablanca" }).format(new Date(item.created_at));
  return <li><Link href={isSafeRelativePath(item.href, "/admin")} className="flex min-h-14 items-center gap-3 rounded-md px-3 py-2 hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400">
    <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-md bg-white/[0.06] text-emerald-300"><FileSearch className="size-4" aria-hidden="true" /></span>
    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{item.title}</span><span className="block truncate text-xs text-white/45">{kind}{item.detail ? ` · ${item.detail}` : ""}</span></span>
    <time dateTime={item.created_at} className="shrink-0 text-xs text-white/40">{date}</time><ArrowRight className="size-4 shrink-0 text-white/35" aria-label={t.openRecord} />
  </Link></li>;
}

function QuickAction({ href, icon: Icon, children }: { href: string; icon: typeof Activity; children: React.ReactNode }) {
  return <Link href={href} className="flex min-h-11 items-center justify-between gap-3 rounded-md border border-white/[0.08] px-3 text-sm font-medium text-white/75 transition-colors hover:border-emerald-400/20 hover:bg-white/[0.04] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"><span className="flex min-w-0 items-center gap-2"><Icon className="size-4 shrink-0 text-emerald-300" aria-hidden="true" /><span className="truncate">{children}</span></span><ArrowRight className="size-4 shrink-0 text-white/35" aria-hidden="true" /></Link>;
}
