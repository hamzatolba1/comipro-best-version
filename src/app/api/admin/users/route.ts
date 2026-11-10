import { requireAdminApi } from "@/lib/auth/server";
import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/security/request-guards";
import { readJsonBody, jsonBodyErrorResponse } from "@/lib/security/json-body";
import { userMutationSchema } from "@/lib/validation/requests";
import { z } from "zod";
import { userRoles } from "@/lib/auth/roles";
import { createPrivilegedClient } from "@/lib/supabase/admin";

const reply = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
export async function GET(request: Request) {
  const session = await requireAdminApi();
  if (session.error) return reply({ error: session.error }, session.status);
  const parsed = z.object({ page: z.coerce.number().int().min(1).max(10000).default(1), search: z.string().max(100).default(""), role: z.enum(userRoles).optional() }).safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) return reply({ error: "Invalid account filters." }, 400);
  const { page, role } = parsed.data;
  const search = parsed.data.search.replace(/[^\p{L}\p{N} @._-]/gu, "").trim();
  let query = session.supabase.from("profiles")
    .select("id,full_name,first_name,last_name,email,phone,company_name,country,city,role,blocked,recruitment_can_update,created_at", { count: "exact" })
    .order("created_at", { ascending: false }).order("id");
  if (role) query = query.eq("role", role);
  if (z.uuid().safeParse(search).success) query = query.eq("id", search);
  else if (search) query = query.or(`email.ilike.%${search}%,full_name.ilike.%${search}%,phone.ilike.%${search}%`);
  const { data, error, count } = await query.range((page - 1) * 25, page * 25 - 1);
  return error ? reply({ error: "Could not load accounts. Please retry." }, 503) : reply({ users: data, total: count, page });
}

export async function PATCH(request: Request) {
  const denied = assertSameOrigin(request);
  if (denied) return denied;
  const session = await requireAdminApi();
  if (session.error) return reply({ error: session.error }, session.status);
  let body;
  try {
    const parsed = userMutationSchema.safeParse(await readJsonBody(request));
    if (!parsed.success) return reply({ error: "Please check the account and permissions." }, 400);
    body = parsed.data;
  } catch (error) { return jsonBodyErrorResponse(error); }
  const { data: current, error: lookupError } = await session.supabase.from("profiles")
    .select("role,blocked,recruitment_can_update").eq("id", body.id).maybeSingle();
  if (lookupError) return reply({ error: "Account permissions could not be loaded." }, 503);
  if (!current) return reply({ error: "Account not found." }, 404);
  if (session.profile?.role !== "super_admin" && (body.role !== undefined || body.recruitment_can_update !== undefined || current.role !== "client")) {
    return reply({ error: "Only the Super Admin can assign roles or change staff permissions." }, 403);
  }
  const expected = body.expected ?? current;
  const { data, error } = await session.supabase.rpc("change_account_access", {
    target: body.id, expected_role: expected.role, expected_blocked: expected.blocked,
    expected_recruitment_write: expected.recruitment_can_update,
    next_role: body.role ?? current.role, next_blocked: body.blocked ?? current.blocked,
    next_recruitment_write: body.recruitment_can_update ?? current.recruitment_can_update,
  });
  if (error) {
    if (error.message.includes("last_super_admin")) return reply({ error: "The last active Super Admin cannot be blocked or demoted." }, 409);
    if (error.code === "40001") return reply({ error: "Permissions changed in another session. Refresh before trying again." }, 409);
    if (error.code === "42501") return reply({ error: "You cannot change this account's permissions." }, 403);
    console.error("[comipro:account-access]", { code: error.code });
    return reply({ error: "Could not update account permissions." }, 503);
  }
  return reply({ user: data });
}

export async function DELETE(request: Request) {
  const denied = assertSameOrigin(request);
  if (denied) return denied;
  const session = await requireAdminApi();
  if (session.error) return reply({ error: session.error }, session.status);
  if (session.profile?.role !== "super_admin") {
    return reply({ error: "Only the Super Admin can permanently delete accounts." }, 403);
  }

  let body: { id: string; confirmation: string };
  try {
    const parsed = z.object({ id: z.uuid(), confirmation: z.string().trim().min(1).max(254) }).strict().safeParse(await readJsonBody(request));
    if (!parsed.success) return reply({ error: "Confirm the account identity before deleting." }, 400);
    body = parsed.data;
  } catch (error) { return jsonBodyErrorResponse(error); }

  if (body.id === session.user?.id) return reply({ error: "You cannot delete the account you are currently using." }, 409);

  try {
    const database = createPrivilegedClient();
    const [{ data: target, error: profileError }, { data: authResult, error: authError }] = await Promise.all([
      database.from("profiles").select("id,role,blocked").eq("id", body.id).maybeSingle(),
      database.auth.admin.getUserById(body.id),
    ]);
    if (profileError || authError) return reply({ error: "Could not verify the account." }, 503);
    if (!target || !authResult.user) return reply({ error: "Account not found." }, 404);

    const expected = (authResult.user.email ?? body.id).toLowerCase();
    if (body.confirmation.toLowerCase() !== expected) {
      return reply({ error: "The confirmation does not match this account." }, 400);
    }

    if (target.role === "super_admin" && !target.blocked) {
      const { count, error } = await database.from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("role", "super_admin")
        .eq("blocked", false);
      if (error) return reply({ error: "Could not verify Super Admin protection." }, 503);
      if ((count ?? 0) <= 1) return reply({ error: "The last active Super Admin cannot be deleted." }, 409);
    }

    const { count: linkedLeads, error: leadsError } = await database.from("recruitment_leads")
      .select("id", { count: "exact", head: true })
      .eq("member_id", body.id);
    if (leadsError) return reply({ error: "Could not verify linked recruitment records; no changes were made." }, 503);
    if ((linkedLeads ?? 0) > 0) {
      return reply({ error: "This member owns referral contacts. Erase or reassign those records first, or block the account to preserve its history." }, 409);
    }

    const { error: deletionError } = await database.auth.admin.deleteUser(body.id);
    if (deletionError) {
      console.error("[comipro:account-delete]", { code: deletionError.code ?? "unknown" });
      return reply({ error: "The account could not be deleted. It may own uploaded files or have linked records; block it to preserve history." }, 409);
    }

    const { error: auditError } = await database.from("admin_activity_logs").insert({
      admin_id: session.user!.id,
      action: "user.delete",
      entity_type: "profile",
      entity_id: body.id,
      metadata: { deleted_role: target.role, permanent: true },
    });
    if (auditError) console.error("[comipro:account-delete-audit]", { code: auditError.code ?? "unknown" });
    return reply({ ok: true, auditRecorded: !auditError });
  } catch (error) {
    if (error instanceof Error && error.message === "setup") return reply({ error: "Account deletion is not configured on the server." }, 503);
    console.error("[comipro:account-delete]", { error: error instanceof Error ? error.name : "unknown" });
    return reply({ error: "The account could not be deleted. No account details were changed." }, 503);
  }
}
