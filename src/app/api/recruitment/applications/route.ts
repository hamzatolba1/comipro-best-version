import { z } from "zod";
import {
  applicationSchema,
  applicationUpdateSchema,
  applicationFiltersSchema,
  applicationStatuses,
  applicationConsent,
  applicationConsentArabic,
  applicationConsentEnglish,
  applicationConsentVersion,
} from "@/lib/recruitment/applications";
import {
  guardRecruitment,
  readJson,
  hashToken,
  apiError,
} from "@/lib/recruitment/server";
import { createPrivilegedClient } from "@/lib/supabase/admin";
import { requireCapability, portalRequestError } from "@/lib/opportunities/server";
import { assertSameOrigin } from "@/lib/security/request-guards";
import { requireAdminApi } from "@/lib/auth/server";

export async function POST(request: Request) {
  const denied = await guardRecruitment(request, "applications", 5);
  if (denied) return denied;
  try {
    const parsed = applicationSchema.safeParse(await readJson(request));
    if (!parsed.success)
      return Response.json(
        {
          error: "invalid",
          fields: [
            ...new Set(parsed.error.issues.map((issue) => issue.path[0])),
          ],
        },
        { status: 400 },
      );
    const database = createPrivilegedClient();
    if (!database) return apiError("setup", 503);
    const { submission_id, ...details } = parsed.data;
    const { data, error } = await database.rpc(
      "submit_recruitment_application",
      {
        submission_hash_value: hashToken(submission_id),
        payload_hash_value: hashToken(JSON.stringify(details)),
        details: {
          ...details,
          consent_version: applicationConsentVersion,
          consent_text:
            details.language === "ar"
              ? applicationConsentArabic
              : details.language === "en"
                ? applicationConsentEnglish
                : applicationConsent,
        },
      },
    );
    if (error)
      return apiError(
        error.message.includes("submission_conflict") ? "conflict" : "setup",
        error.message.includes("submission_conflict") ? 409 : 503,
      );
    return Response.json(
      { ok: true, reference: data },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return error instanceof Error && error.message === "setup"
      ? apiError("setup", 503)
      : portalRequestError(error);
  }
}

export async function GET(request: Request) {
  try {
    const session = await requireCapability("recruitment.read");
    if (session.error) return apiError(session.error, session.status);
    const f = applicationFiltersSchema.parse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    if (f.id) {
      const [record, history] = await Promise.all([
        session.supabase
          .from("recruitment_applications")
          .select(
            "id,full_name,phone,email,city,category,experience,motivation,status,notes,created_at,updated_at,consent_at,consent_version",
          )
          .eq("id", f.id)
          .single(),
        session.supabase
          .from("recruitment_application_history")
          .select("id,actor_id,old_status,new_status,notes_changed,created_at")
          .eq("application_id", f.id)
          .order("created_at", { ascending: false })
          .limit(100),
      ]);
      if (record.error || history.error) return apiError("setup", 503);
      return Response.json(
        { application: record.data, history: history.data },
        { headers: { "Cache-Control": "no-store" } },
      );
    }
    let query = session.supabase
      .from("recruitment_applications")
      .select("id,full_name,phone,email,city,category,status,created_at", {
        count: "exact",
      });
    const search = f.search.replace(/[^\p{L}\p{N}@.+ -]/gu, "").trim();
    if (search)
      query = query.or(
        `full_name.ilike.%${search}%,phone.ilike.%${search}%,email.ilike.%${search}%,city.ilike.%${search}%`,
      );
    if (f.status) query = query.eq("status", f.status);
    if (f.category) query = query.eq("category", f.category);
    if (f.since) query = query.gte("created_at", f.since);
    if (f.until) query = query.lt("created_at", f.until);
    query = query
      .order(f.sort === "name" ? "full_name" : "created_at", {
        ascending: f.sort !== "newest",
      })
      .order("id");
    const counts = await Promise.all(
      applicationStatuses.map((status) =>
        session.supabase
          .from("recruitment_applications")
          .select("id", { count: "exact", head: true })
          .eq("status", status),
      ),
    );
    const recent = await session.supabase
      .from("recruitment_applications")
      .select("id", { count: "exact", head: true })
      .gte("created_at", new Date(Date.now() - 7 * 86400000).toISOString());
    const { data, error, count } = await query.range(
      (f.page - 1) * 25,
      f.page * 25 - 1,
    );
    if (error || recent.error || counts.some((v) => v.error))
      return apiError("setup", 503);
    return Response.json(
      {
        items: data,
        total: count,
        summary: Object.fromEntries(
          counts.map((v, i) => [applicationStatuses[i], v.count ?? 0]),
        ),
        recent: recent.count ?? 0,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return apiError("invalid", 400);
  }
}
export async function PATCH(request: Request) {
  const denied = await guardRecruitment(request, "application-admin", 30);
  if (denied) return denied;
  try {
    const session = await requireCapability("recruitment.update");
    if (session.error) return apiError(session.error, session.status);
    const value = applicationUpdateSchema.parse(await readJson(request));
    const { error } = await session.supabase.rpc(
      "update_recruitment_application",
      {
        application_id_value: value.id,
        expected_status_value: value.expected_status,
        status_value: value.status,
        notes_value: value.notes,
      },
    );
    return error
      ? apiError(
          error.message.includes("status_conflict") ? "conflict" : "failed",
          error.message.includes("status_conflict") ? 409 : 503,
        )
      : Response.json({ ok: true });
  } catch {
    return apiError("invalid", 400);
  }
}

export async function DELETE(request: Request) {
  const denied = assertSameOrigin(request);
  if (denied) return denied;
  const session = await requireAdminApi();
  if (session.error) return apiError(session.error, session.status);
  if (session.profile?.role !== "super_admin") {
    return apiError("Only the Super Admin can permanently delete job applications.", 403);
  }

  try {
    const parsed = z.object({ id: z.uuid(), confirmation: z.literal("DELETE") }).strict().safeParse(await readJson(request));
    if (!parsed.success) return apiError("Confirm the application deletion before continuing.", 400);
    const database = createPrivilegedClient();
    const { data: deleted, error } = await database.from("recruitment_applications")
      .delete()
      .eq("id", parsed.data.id)
      .select("id")
      .maybeSingle();
    if (error) {
      console.error("[comipro:candidate-delete]", { code: error.code ?? "unknown" });
      return apiError("The application could not be deleted.", 503);
    }
    if (!deleted) return apiError("Application not found.", 404);

    const { error: auditError } = await database.from("admin_activity_logs").insert({
      admin_id: session.user!.id,
      action: "recruitment.application_delete",
      entity_type: "recruitment_application",
      entity_id: parsed.data.id,
      metadata: { permanent: true },
    });
    if (auditError) console.error("[comipro:candidate-delete-audit]", { code: auditError.code ?? "unknown" });
    return Response.json({ ok: true, auditRecorded: !auditError }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return error instanceof Error && error.message === "setup"
      ? apiError("setup", 503)
      : portalRequestError(error);
  }
}
