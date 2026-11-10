import { AdminSimplePage } from "@/components/admin/admin-simple-page";
import { Card, CardBody } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { ChartNoAxesCombined } from "lucide-react";
import { assertQuerySucceeded } from "@/lib/server/query";
import { cookies } from "next/headers";
import { LANGUAGE_COOKIE, languageFromCookie } from "@/i18n/locale";
import { adminPageText } from "@/i18n/admin-pages";

async function countByStatus() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_order_status_counts");
  assertQuerySucceeded(error, "admin.analytics");
  const rows = (data ?? []) as { status: string; total: number }[];
  return rows.reduce<Record<string, number>>((acc, row) => {
    acc[row.status] = Number(row.total);
    return acc;
  }, {});
}

export default async function AdminAnalyticsPage() {
  const cookieStore = await cookies();
  const language = languageFromCookie(cookieStore.get(LANGUAGE_COOKIE)?.value);
  const t = adminPageText[language];
  const statuses = await countByStatus();

  return (
    <AdminSimplePage eyebrow="Analytics" title="Operational performance and service popularity." description="Track orders, completion rate, countries, users, and service demand from one analytics surface." icon={<ChartNoAxesCombined className="h-7 w-7" />}>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Object.entries(statuses).length ? Object.entries(statuses).map(([status, value]) => (
          <Card key={status} className="border-white/10 bg-white/[0.04] text-white">
            <CardBody>
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-white/45">{status.replace("_", " ")}</p>
              <p className="mt-3 text-4xl font-black">{value}</p>
            </CardBody>
          </Card>
        )) : (
          <Card className="border-white/10 bg-white/[0.04] text-white">
            <CardBody>
              <p className="text-sm text-white/60">{t.analyticsEmpty}</p>
            </CardBody>
          </Card>
        )}
      </div>
    </AdminSimplePage>
  );
}
