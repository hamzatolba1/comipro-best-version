import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { portalContentKinds, portalContentSchema } from "@/lib/opportunities/domain";
import { requireCapability, portalReply, portalDatabaseError, portalRequestError } from "@/lib/opportunities/server";
import { guardRecruitment, readJson } from "@/lib/recruitment/server";

export async function GET(request: Request) {
  const parsed = z.object({ scope: z.enum(["public", "members", "admin"]).default("public"), page: z.coerce.number().int().min(1).max(10000).default(1), search: z.string().max(100).default(""), kind: z.enum(portalContentKinds).optional() }).safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) return portalReply({ error: "invalid" }, 400);
  const { scope, page, kind, search } = parsed.data;
  const database = await createClient();
  if (scope === "admin") {
    const session = await requireCapability("opportunities.manage");
    if (session.error) return portalReply({ error: session.error }, session.status);
  }
  if (scope === "members") {
    const { data, error } = await database.rpc("portal_member_access");
    if (error || data !== true) return portalReply({ error: "credentials" }, error ? 503 : 403);
  }
  let query = database.from("portal_contents").select("id,kind,title,body,visibility,status,file_path,created_at,updated_at", { count: "exact" }).order("created_at", { ascending: false }).order("id");
  if (scope !== "admin") query = query.eq("status", "published");
  if (scope === "public") query = query.eq("visibility", "public");
  if (kind) query = query.eq("kind", kind);
  const safe = search.replace(/[^\p{L}\p{N} -]/gu, "");
  if (safe) query = query.or(`title->>fr.ilike.%${safe}%,title->>ar.ilike.%${safe}%`);
  const { data, error, count } = await query.range((page - 1) * 12, page * 12 - 1);
  return error ? portalReply({ error: "failed" }, 503) : portalReply({ items: data, total: count, page });
}
export async function POST(request: Request) {
  const denied = await guardRecruitment(request, "portal-content", 30);
  if (denied) return denied;
  const session = await requireCapability("opportunities.manage");
  if (session.error) return portalReply({ error: session.error }, session.status);
  try {
    const { id, expected_updated_at, ...payload } = portalContentSchema.parse(await readJson(request));
    if (id && !expected_updated_at) return portalReply({ error: "invalid" }, 400);
    const { data, error } = await session.supabase.rpc("save_portal_content", { target: id ?? null, expected: expected_updated_at ?? null, payload });
    return error ? portalDatabaseError(error) : portalReply({ ok: true, id: data }, id ? 200 : 201);
  } catch (error) { return portalRequestError(error); }
}
