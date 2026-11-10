import { requireAdminApi } from "@/lib/auth/server";
import { createPrivilegedClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";
import { z } from "zod";

const reply = (body: unknown, status = 200) => NextResponse.json(body, {
  status,
  headers: { "Cache-Control": "private, no-store" },
});

export async function GET(request: Request) {
  const session = await requireAdminApi();
  if (session.error) return reply({ error: session.error }, session.status);
  if (session.profile?.role !== "super_admin") return reply({ error: "Super Admin access required." }, 403);

  const parsed = z.object({ page: z.coerce.number().int().min(1).max(10000).default(1) })
    .safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) return reply({ error: "Invalid audit filters." }, 400);

  try {
    const database = createPrivilegedClient();
    const from = (parsed.data.page - 1) * 50;
    const { data: events, error, count } = await database.from("admin_activity_logs")
      .select("admin_id,action,entity_id,metadata,created_at", { count: "exact" })
      .eq("action", "user.password_reset")
      .order("created_at", { ascending: false })
      .range(from, from + 49);
    if (error) return reply({ error: "Could not load password audit events." }, 503);

    const ids = [...new Set((events ?? []).flatMap((event) => [event.admin_id, event.entity_id]).filter((id): id is string => !!id))];
    const { data: profiles, error: profileError } = ids.length
      ? await database.from("profiles").select("id,full_name,email,role").in("id", ids)
      : { data: [], error: null };
    if (profileError) return reply({ error: "Could not load audit account details." }, 503);
    const accounts = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
    const items = (events ?? []).map((event) => ({
      admin_id: event.admin_id,
      admin_name: event.admin_id ? accounts.get(event.admin_id)?.full_name ?? null : null,
      admin_email: event.admin_id ? accounts.get(event.admin_id)?.email ?? null : null,
      target_id: event.entity_id,
      target_name: event.entity_id ? accounts.get(event.entity_id)?.full_name ?? null : null,
      target_email: event.entity_id ? accounts.get(event.entity_id)?.email ?? null : null,
      metadata: event.metadata,
      created_at: event.created_at,
    }));
    return reply({ items, total: count ?? 0, page: parsed.data.page, pageSize: 50 });
  } catch (error) {
    if (error instanceof Error && error.message === "setup") return reply({ error: "Password audit is not configured on the server." }, 503);
    console.error("[comipro:password-audit]", { name: error instanceof Error ? error.name : "unknown" });
    return reply({ error: "Could not load password audit events." }, 503);
  }
}
