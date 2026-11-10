import { z } from "zod";
import { portalApplicationSchema, portalApplicationStatuses, portalReviewSchema } from "@/lib/opportunities/domain";
import { portalReply, portalDatabaseError, portalRequestError, requireCapability } from "@/lib/opportunities/server";
import { guardRecruitment, readJson, hashToken } from "@/lib/recruitment/server";
import { createPrivilegedClient } from "@/lib/supabase/admin";
import { getCurrentUserWithProfile } from "@/lib/auth/server";
import { scheduleRecruitmentAccountEmails } from "@/lib/recruitment/email";

export async function POST(request: Request) {
  const denied = await guardRecruitment(request, "portal-applications", 8);
  if (denied) return denied;
  try {
    const body = await readJson(request);
    const action = z.object({ action: z.enum(["submit", "status", "claim"]) }).parse(body).action;
    if (action === "submit") {
      const { action: _, ...input } = body as Record<string, unknown>;
      void _;
      const { request_id, token, ...payload } = portalApplicationSchema.parse(input);
      const database = createPrivilegedClient();
      const { data, error } = await database.rpc("submit_portal_application", { submission: hashToken(request_id), claim: hashToken(token), digest: hashToken(JSON.stringify({ payload, token })), payload });
      if (error) return portalDatabaseError(error);
      scheduleRecruitmentAccountEmails();
      return portalReply({ reference: data, ok: true }, 201);
    }
    const { token } = z.object({ action: z.string(), token: z.string().regex(/^[a-f0-9]{64}$/) }).strict().parse(body);
    if (action === "claim") {
      const session = await getCurrentUserWithProfile();
      if (!session.user || !session.profile || session.profile.blocked) return portalReply({ error: "credentials" }, 401);
      const { data, error } = await session.supabase.rpc("claim_portal_application", { claim: hashToken(token) });
      if (error) return portalDatabaseError(error);
      scheduleRecruitmentAccountEmails();
      return portalReply({ ok: true, member: data });
    }
    const { data, error } = await createPrivilegedClient().rpc("portal_application_status", { claim: hashToken(token) });
    if (error) return portalDatabaseError(error);
    return data ? portalReply({ application: data }) : portalReply({ error: "not_found" }, 404);
  } catch (error) {
    return portalRequestError(error);
  }
}
export async function GET(request: Request) {
  const session = await requireCapability("members.read");
  if (session.error) return portalReply({ error: session.error }, session.status);
  const parsed = z.object({ page: z.coerce.number().int().min(1).max(10000).default(1), search: z.string().trim().max(100).default(""), status: z.enum(portalApplicationStatuses).optional(), id: z.uuid().optional() }).safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) return portalReply({ error: "invalid" }, 400);
  const { page, status, id } = parsed.data;
  if (id) {
    const { data, error } = await session.supabase.from("portal_applications").select("id,full_name,email,phone,city,country,username,membership_number,message,language,status,public_reply,internal_notes,claimed_by,created_at,updated_at,consent_at").eq("id", id).single();
    const history = await session.supabase.from("portal_application_history").select("id,old_status,new_status,created_at,actor_id").eq("application_id", id).order("created_at", { ascending: false }).limit(100);
    return error || history.error ? portalReply({ error: "failed" }, 503) : portalReply({ application: data, history: history.data });
  }
  let query = session.supabase.from("portal_applications").select("id,full_name,email,phone,city,country,status,claimed_by,created_at", { count: "exact" }).order("created_at", { ascending: false }).order("id");
  const search = parsed.data.search.replace(/[^\p{L}\p{N}@.+ -]/gu, "");
  if (search) query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%,city.ilike.%${search}%,phone.ilike.%${search}%`);
  if (status) query = query.eq("status", status);
  const { data, count, error } = await query.range((page - 1) * 25, page * 25 - 1);
  return error ? portalReply({ error: "failed" }, 503) : portalReply({ items: data, total: count, page });
}
export async function PATCH(request: Request) {
  const denied = await guardRecruitment(request, "portal-review", 30);
  if (denied) return denied;
  const session = await requireCapability("members.update");
  if (session.error) return portalReply({ error: session.error }, session.status);
  try {
    const input = portalReviewSchema.parse(await readJson(request));
    const { error } = await session.supabase.rpc("review_portal_application", { target: input.id, expected: input.expected_status, decision: input.status, reply: input.public_reply, notes: input.internal_notes });
    if (error) return portalDatabaseError(error);
    scheduleRecruitmentAccountEmails();
    return portalReply({ ok: true });
  } catch (error) { return portalRequestError(error); }
}
