import { z } from "zod";
import { guardRecruitment, readJson } from "@/lib/recruitment/server";
import { sendRecruitmentAccountEmails } from "@/lib/recruitment/email";
import { emailConfiguration, emailDeliveryStatuses, emailJobStatuses } from "@/lib/recruitment/email-domain";
import { portalDatabaseError, portalReply, portalRequestError, requireCapability } from "@/lib/opportunities/server";

export const maxDuration = 120;

export async function GET(request: Request) {
  const session = await requireCapability("email.manage");
  if (session.error) return portalReply({ error: session.error }, session.status);
  const parsed = z.object({
    page: z.coerce.number().int().min(1).max(10000).default(1),
    status: z.enum(emailJobStatuses).optional(), delivery: z.enum(emailDeliveryStatuses).optional(),
    search: z.string().trim().max(100).default(""),
  }).strict().safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) return portalReply({ error: "invalid" }, 400);
  const { page, status, delivery, search } = parsed.data;
  let query = session.supabase.from("recruitment_email_outbox")
    .select("id,member_id,application_id,kind,status,delivery_status,attempts,terminal,last_error,created_at,sent_at,first_attempt_at,next_attempt_at,provider_id", { count: "exact" })
    .order("created_at", { ascending: false }).order("id");
  if (status) query = query.eq("status", status);
  if (delivery) query = query.eq("delivery_status", delivery);
  if (search) {
    if (!z.uuid().safeParse(search).success) return portalReply({ items: [], total: 0, page, configuration: emailConfiguration(process.env) });
    query = query.or(`id.eq.${search},member_id.eq.${search},application_id.eq.${search}`);
  }
  const { data, count, error } = await query.range((page - 1) * 25, page * 25 - 1);
  return error ? portalReply({ error: "queue_unavailable", configuration: emailConfiguration(process.env) }, 503) : portalReply({ items: data, total: count, page, configuration: emailConfiguration(process.env) });
}

export async function POST(request: Request) {
  const guard = await guardRecruitment(request, "email", 3);
  if (guard) return guard;
  const session = await requireCapability("email.manage");
  if (session.error) return portalReply({ error: session.error }, session.status);
  const configuration = emailConfiguration(process.env);
  if (!configuration.ready) return portalReply({ error: "email_configuration", configuration }, 503);
  try { return portalReply(await sendRecruitmentAccountEmails()); }
  catch { return portalReply({ error: "queue_unavailable" }, 503); }
}

export async function PATCH(request: Request) {
  const guard = await guardRecruitment(request, "email-retry", 10);
  if (guard) return guard;
  const session = await requireCapability("email.manage");
  if (session.error) return portalReply({ error: session.error }, session.status);
  const configuration = emailConfiguration(process.env);
  if (!configuration.ready) return portalReply({ error: "email_configuration", configuration }, 503);
  try {
    const { id, attempts } = z.object({ id: z.uuid(), attempts: z.number().int().min(1).max(4) }).strict().parse(await readJson(request));
    const { error } = await session.supabase.rpc("retry_recruitment_email", { target: id, expected_attempts: attempts });
    if (error) return portalDatabaseError(error);
    return portalReply({ ok: true });
  } catch (error) { return portalRequestError(error); }
}
