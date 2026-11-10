import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { LiveAdminRefresh } from "@/components/admin/live-admin-refresh";
import { loadAdminDashboard } from "@/lib/admin/dashboard";
import { getDashboardDateWindow } from "@/lib/admin/dashboard-range";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AdminOverviewPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const window = getDashboardDateWindow(first(params.range), first(params.from), first(params.to));
  const search = (first(params.q) ?? "").trim().slice(0, 100);
  const { snapshot, migrationRequired, failed } = await loadAdminDashboard(window, search);

  return <>
    <LiveAdminRefresh />
    <AdminDashboard window={window} search={search} snapshot={snapshot} migrationRequired={migrationRequired} failed={failed} />
  </>;
}
