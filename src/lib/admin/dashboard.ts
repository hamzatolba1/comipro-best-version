import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { DashboardDateWindow } from "./dashboard-range";

export type DashboardMetricKey =
  | "orders_total" | "orders_period" | "orders_previous" | "orders_active_period" | "orders_completed_period" | "orders_cancelled_period"
  | "customers_total" | "customers_active" | "customers_period" | "customers_previous" | "customers_returning"
  | "services_enabled" | "unread_admin_notifications"
  | "members_total" | "members_active" | "members_period" | "members_previous" | "members_pending"
  | "membership_applications_total" | "membership_applications_period" | "membership_applications_previous" | "membership_applications_pending" | "membership_applications_approved" | "membership_applications_rejected"
  | "career_applications_total" | "career_applications_period" | "career_applications_previous" | "career_applications_pending" | "career_applications_accepted" | "career_applications_rejected";

export type DashboardMetricValues = Record<DashboardMetricKey, number | null>;
export type DashboardSeriesPoint = {
  date: string;
  orders: number;
  customers: number;
  members: number;
  membership_applications: number;
  career_applications: number;
};
export type DashboardCountRow = { status: string; total: number };
export type DashboardActivity = {
  created_at: string;
  kind: string;
  title: string;
  detail: string | null;
  href: string;
};
export type DashboardSearchResult = DashboardActivity;
export type DashboardSnapshot = {
  metrics: DashboardMetricValues;
  daily: DashboardSeriesPoint[];
  order_statuses: DashboardCountRow[];
  payment_statuses: DashboardCountRow[];
  activity: DashboardActivity[];
  search_results: DashboardSearchResult[];
  revenue_configured: false;
};

function countValue(result: { count: number | null; error: unknown }): number | null {
  return result.error ? null : result.count ?? 0;
}

function blankSnapshot(metrics: DashboardMetricValues): DashboardSnapshot {
  return {
    metrics,
    daily: [],
    order_statuses: [],
    payment_statuses: [],
    activity: [],
    search_results: [],
    revenue_configured: false,
  };
}

async function loadBasicSnapshot(window: DashboardDateWindow): Promise<DashboardSnapshot> {
  const supabase = await createClient();
  const currentOrders = () => supabase.from("orders").select("id", { count: "exact", head: true }).gte("created_at", window.from).lt("created_at", window.to);
  const previousOrders = () => supabase.from("orders").select("id", { count: "exact", head: true }).gte("created_at", window.previousFrom).lt("created_at", window.previousTo);
  const currentCustomers = () => supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "client").gte("created_at", window.from).lt("created_at", window.to);
  const previousCustomers = () => supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "client").gte("created_at", window.previousFrom).lt("created_at", window.previousTo);
  const currentMembers = () => supabase.from("recruitment_members").select("user_id", { count: "exact", head: true }).gte("created_at", window.from).lt("created_at", window.to);
  const previousMembers = () => supabase.from("recruitment_members").select("user_id", { count: "exact", head: true }).gte("created_at", window.previousFrom).lt("created_at", window.previousTo);
  const currentMembershipApplications = () => supabase.from("portal_applications").select("id", { count: "exact", head: true }).gte("created_at", window.from).lt("created_at", window.to);
  const previousMembershipApplications = () => supabase.from("portal_applications").select("id", { count: "exact", head: true }).gte("created_at", window.previousFrom).lt("created_at", window.previousTo);
  const currentCareerApplications = () => supabase.from("recruitment_applications").select("id", { count: "exact", head: true }).gte("created_at", window.from).lt("created_at", window.to);
  const previousCareerApplications = () => supabase.from("recruitment_applications").select("id", { count: "exact", head: true }).gte("created_at", window.previousFrom).lt("created_at", window.previousTo);

  const results = await Promise.all([
    supabase.from("orders").select("id", { count: "exact", head: true }),
    currentOrders(),
    previousOrders(),
    supabase.from("orders").select("id", { count: "exact", head: true }).gte("created_at", window.from).lt("created_at", window.to).in("status", ["submitted", "under_review", "information_required", "quote_prepared", "quote_sent", "quote_accepted", "awaiting_payment", "payment_under_review", "payment_approved", "scheduled", "in_progress", "client_review", "revision_requested"]),
    supabase.from("orders").select("id", { count: "exact", head: true }).gte("created_at", window.from).lt("created_at", window.to).eq("status", "completed"),
    supabase.from("orders").select("id", { count: "exact", head: true }).gte("created_at", window.from).lt("created_at", window.to).eq("status", "cancelled"),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "client"),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "client").eq("blocked", false),
    currentCustomers(),
    previousCustomers(),
    supabase.from("service_catalog").select("id", { count: "exact", head: true }).eq("enabled", true),
    supabase.from("notifications").select("id", { count: "exact", head: true }).eq("audience", "admin").eq("read", false),
    supabase.from("recruitment_members").select("user_id", { count: "exact", head: true }),
    supabase.from("recruitment_members").select("user_id", { count: "exact", head: true }).eq("status", "active"),
    currentMembers(),
    previousMembers(),
    supabase.from("recruitment_members").select("user_id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("portal_applications").select("id", { count: "exact", head: true }),
    currentMembershipApplications(),
    previousMembershipApplications(),
    supabase.from("portal_applications").select("id", { count: "exact", head: true }).in("status", ["pending", "reviewing", "information_requested"]),
    supabase.from("portal_applications").select("id", { count: "exact", head: true }).eq("status", "approved"),
    supabase.from("portal_applications").select("id", { count: "exact", head: true }).eq("status", "rejected"),
    supabase.from("recruitment_applications").select("id", { count: "exact", head: true }),
    currentCareerApplications(),
    previousCareerApplications(),
    supabase.from("recruitment_applications").select("id", { count: "exact", head: true }).in("status", ["new", "reviewing", "shortlisted"]),
    supabase.from("recruitment_applications").select("id", { count: "exact", head: true }).eq("status", "accepted"),
    supabase.from("recruitment_applications").select("id", { count: "exact", head: true }).eq("status", "rejected"),
  ]);
  const n = (index: number) => countValue(results[index]);

  return blankSnapshot({
    orders_total: n(0), orders_period: n(1), orders_previous: n(2), orders_active_period: n(3), orders_completed_period: n(4), orders_cancelled_period: n(5),
    customers_total: n(6), customers_active: n(7), customers_period: n(8), customers_previous: n(9), customers_returning: null,
    services_enabled: n(10), unread_admin_notifications: n(11),
    members_total: n(12), members_active: n(13), members_period: n(14), members_previous: n(15), members_pending: n(16),
    membership_applications_total: n(17), membership_applications_period: n(18), membership_applications_previous: n(19), membership_applications_pending: n(20), membership_applications_approved: n(21), membership_applications_rejected: n(22),
    career_applications_total: n(23), career_applications_period: n(24), career_applications_previous: n(25), career_applications_pending: n(26), career_applications_accepted: n(27), career_applications_rejected: n(28),
  });
}

export async function loadAdminDashboard(window: DashboardDateWindow, search: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_dashboard_snapshot", {
    p_from: window.from,
    p_until: window.to,
    p_previous_from: window.previousFrom,
    p_previous_until: window.previousTo,
    p_search: search,
  });

  if (!error && data && typeof data === "object") {
    return { snapshot: data as unknown as DashboardSnapshot, migrationRequired: false, failed: false };
  }

  console.error(JSON.stringify({ event: "admin_dashboard_aggregation_unavailable", code: error?.code ?? "empty_response" }));
  const snapshot = await loadBasicSnapshot(window);
  const hasCoreFailure = snapshot.metrics.orders_total === null || snapshot.metrics.customers_total === null;
  return { snapshot, migrationRequired: true, failed: hasCoreFailure };
}
