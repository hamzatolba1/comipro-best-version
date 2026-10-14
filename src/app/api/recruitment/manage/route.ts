import { z } from "zod";
import { scheduleRecruitmentAccountEmails } from "@/lib/recruitment/email";
import {
  recruitmentSession,
  guardRecruitment,
  readJson,
  apiError,
} from "@/lib/recruitment/server";
import {
  csvCell,
  followUpStatuses,
  interests,
  leadSchema,
  memberStatuses,
  settingsSchema,
} from "@/lib/recruitment/domain";

const filtersSchema = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  search: z.string().max(100).default(""),
  status: z.enum(followUpStatuses).optional(),
  interest: z.enum(interests).optional(),
  member: z.uuid().optional(),
  country: z.string().max(100).optional(),
  since: z.iso.datetime().optional(),
  until: z.iso.datetime().optional(),
  oldest: z.enum(["true", "false"]).default("false"),
  view: z
    .enum(["leads", "members", "summary", "settings", "audit", "export"])
    .default("leads"),
  admin: z.enum(["true", "false"]).default("false"),
});
const leadColumns =
  "id,member_id,full_name,phone,email,city,country,interest,status,notes,duplicate_suspect,created_at,consent_at,consent_version,language";
export async function GET(request: Request) {
  try {
    const filters = filtersSchema.parse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    const admin = filters.admin === "true";
    const session = await recruitmentSession(admin);
    if (session.error) return apiError(session.error, session.status);
    if (["members", "settings", "audit"].includes(filters.view) && !admin)
      return apiError("credentials", 403);
    if (filters.view === "settings") {
      const { data, error } = await session.supabase
        .from("recruitment_settings")
        .select("content")
        .eq("id", true)
        .single();
      return error ? apiError("setup", 503) : Response.json(data);
    }
    if (filters.view === "summary") {
      const { data, error } = await session.supabase.rpc(
        "recruitment_summary",
        {
          since: filters.since ?? "2000-01-01T00:00:00Z",
          until_date: filters.until ?? new Date().toISOString(),
        },
      );
      return error ? apiError("failed", 503) : Response.json({ summary: data });
    }
    if (filters.view === "members" || filters.view === "audit") {
      const table =
        filters.view === "members"
          ? "recruitment_members"
          : "recruitment_audit";
      let query = session.supabase
        .from(table)
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false });
      if (filters.search && table === "recruitment_members")
        query = query.ilike(
          "full_name",
          `%${filters.search.replace(/[%_]/g, "")}%`,
        );
      const { data, error, count } = await query.range(
        (filters.page - 1) * 25,
        filters.page * 25 - 1,
      );
      return error
        ? apiError("failed", 503)
        : Response.json({ items: data, total: count, page: filters.page });
    }
    let query = session.supabase
      .from("recruitment_leads")
      .select(leadColumns, { count: "exact" });
    if (!admin) query = query.eq("member_id", session.user!.id);
    if (filters.member) query = query.eq("member_id", filters.member);
    if (filters.status) query = query.eq("status", filters.status);
    if (filters.interest) query = query.eq("interest", filters.interest);
    if (filters.country) query = query.eq("country", filters.country);
    if (filters.since) query = query.gte("created_at", filters.since);
    if (filters.until) query = query.lt("created_at", filters.until);
    const search = filters.search.replace(/[^\p{L}\p{N} -]/gu, "").trim();
    if (search)
      query = query.or(`full_name.ilike.%${search}%,city.ilike.%${search}%`);
    query = query
      .order("created_at", { ascending: filters.oldest === "true" })
      .order("id");
    const exporting = filters.view === "export";
    const { data, error, count } = await query.range(
      exporting ? 0 : (filters.page - 1) * 25,
      exporting ? 4999 : filters.page * 25 - 1,
    );
    if (error) return apiError("failed", 503);
    if (exporting) {
      if ((count ?? 0) > 5000) return apiError("invalid", 413);
      const { error: auditError } = await session.supabase.rpc(
        "recruitment_record_export",
      );
      if (auditError) return apiError("failed", 503);
      const columns = [
        "id",
        "full_name",
        "city",
        "country",
        "phone",
        "email",
        "interest",
        "status",
        "created_at",
        "member_id",
      ] as const;
      const csv =
        "\uFEFF" +
        [
          columns.map(csvCell).join(","),
          ...(data ?? []).map((row) =>
            columns.map((column) => csvCell(row[column])).join(","),
          ),
        ].join("\r\n");
      return new Response(csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition":
            "attachment; filename=recruitment-contacts.csv",
          "Cache-Control": "no-store",
        },
      });
    }
    return Response.json(
      { items: data, total: count, page: filters.page },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return apiError("invalid");
  }
}
export async function PATCH(request: Request) {
  const guard = await guardRecruitment(request, "manage", 30);
  if (guard) return guard;
  try {
    const body = z
      .object({
        action: z.enum(["follow_up", "review", "settings", "correct", "erase"]),
        payload: z.unknown(),
      })
      .strict()
      .parse(await readJson(request));
    const session = await recruitmentSession(body.action !== "follow_up");
    if (session.error) return apiError(session.error, session.status);
    if (body.action === "follow_up") {
      const payload = z
        .object({
          id: z.uuid(),
          status: z.enum(followUpStatuses),
          notes: z.string().trim().max(5000),
        })
        .strict()
        .parse(body.payload);
      const { data, error } = await session.supabase
        .from("recruitment_leads")
        .update({ status: payload.status, notes: payload.notes })
        .eq("id", payload.id)
        .select("id")
        .maybeSingle();
      return error
        ? apiError("failed", 503)
        : !data
          ? apiError("credentials", 404)
          : Response.json({ ok: true });
    }
    if (body.action === "review") {
      const payload = z
        .object({
          user_id: z.uuid(),
          status: z.enum(memberStatuses),
          note: z.string().trim().min(3).max(2000),
          verified: z.boolean(),
        })
        .strict()
        .parse(body.payload);
      if (payload.status === "active" && !payload.verified)
        return apiError("invalid");
      const { error } = await session.supabase.rpc("recruitment_review", {
        member: payload.user_id,
        decision: payload.status,
        note: payload.note,
      });
      if (!error) scheduleRecruitmentAccountEmails();
      return error ? apiError("failed", 503) : Response.json({ ok: true });
    }
    if (body.action === "settings") {
      const content = settingsSchema.parse(body.payload);
      const { data, error } = await session.supabase
        .from("recruitment_settings")
        .update({ content })
        .eq("id", true)
        .select("id")
        .maybeSingle();
      return error || !data
        ? apiError("failed", 503)
        : Response.json({ ok: true });
    }
    const payload = z
      .object({
        id: z.uuid(),
        correction: leadSchema
          .omit({ consent: true, language: true })
          .optional(),
      })
      .strict()
      .parse(body.payload);
    if (body.action === "correct" && !payload.correction)
      return apiError("invalid");
    const { error } = await session.supabase.rpc("recruitment_correct", {
      lead: payload.id,
      correction: payload.correction ?? {},
      erase: body.action === "erase",
    });
    return error ? apiError("failed", 503) : Response.json({ ok: true });
  } catch {
    return apiError("invalid");
  }
}
