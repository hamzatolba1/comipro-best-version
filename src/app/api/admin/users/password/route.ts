import { requireAdminApi } from "@/lib/auth/server";
import { createPrivilegedClient } from "@/lib/supabase/admin";
import { adminPasswordResetSchema } from "@/lib/security/admin-password-reset";
import { assertSameOrigin } from "@/lib/security/request-guards";
import { readJsonBody, jsonBodyErrorResponse } from "@/lib/security/json-body";
import { getClientIp, rateLimit } from "@/lib/security/rate-limit";
import { NextResponse } from "next/server";
import { z } from "zod";

const reply = (body: unknown, status = 200) => NextResponse.json(body, {
  status,
  headers: { "Cache-Control": "private, no-store" },
});

export async function POST(request: Request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  const session = await requireAdminApi();
  if (session.error) return reply({ error: session.error }, session.status);
  if (session.profile?.role !== "super_admin") {
    return reply({ error: "Only a Super Admin can reset another account's password." }, 403);
  }

  const limit = await rateLimit({
    key: `admin-password-reset:${session.user!.id}:${getClientIp(request)}`,
    limit: 8,
    windowMs: 10 * 60_000,
  });
  if (!limit.allowed) return reply({ error: "Too many password resets. Wait before trying again." }, 429);

  let input: ReturnType<typeof adminPasswordResetSchema.parse>;
  try {
    input = adminPasswordResetSchema.parse(await readJsonBody(request));
  } catch (error) {
    if (error instanceof z.ZodError) return reply({ error: "Use 12 or more characters with uppercase, lowercase, a number and a symbol; ensure both fields match." }, 400);
    return jsonBodyErrorResponse(error);
  }

  if (input.id === session.user!.id) {
    return reply({ error: "Use the account's own password recovery flow to change your password." }, 409);
  }

  let targetRole = "unknown";
  let recordFailure: ((reasonCode: string) => Promise<void>) | undefined;
  try {
    const database = createPrivilegedClient();
    const audit = async (accountRole: string, outcome: "success" | "failure", reasonCode?: string) => {
      const { error } = await database.from("admin_activity_logs").insert({
        admin_id: session.user!.id,
        action: "user.password_reset",
        entity_type: "auth_user",
        entity_id: input.id,
        metadata: {
          account_role: accountRole,
          method: input.method,
          outcome,
          ...(reasonCode ? { reason_code: reasonCode } : {}),
        },
      });
      if (error) console.error("[comipro:password-reset-audit]", { code: error.code ?? "unknown" });
      return !error;
    };
    recordFailure = async (reasonCode) => { await audit(targetRole, "failure", reasonCode); };

    const [{ data: target, error: profileError }, { data: authData, error: authError }] = await Promise.all([
      database.from("profiles").select("id,role").eq("id", input.id).maybeSingle(),
      database.auth.admin.getUserById(input.id),
    ]);
    if (profileError || authError) {
      await recordFailure("account_lookup_failed");
      return reply({ error: "Could not verify the target account." }, 503);
    }
    if (!target || !authData.user) {
      await audit(target?.role ?? "unknown", "failure", "account_not_found");
      return reply({ error: "Account not found." }, 404);
    }
    targetRole = target.role;

    const { error } = await database.auth.admin.updateUserById(input.id, {
      password: input.password,
    });
    if (error) {
      const code = typeof error.code === "string" ? error.code.slice(0, 64) : "auth_update_failed";
      await audit(target.role, "failure", code);
      const rejected = typeof error.status === "number" && error.status >= 400 && error.status < 500;
      return reply({ error: rejected ? "The password was rejected. Use a stronger password and retry." : "Could not reset the password. Please retry." }, rejected ? 400 : 503);
    }

    const auditRecorded = await audit(target.role, "success");
    return reply({ ok: true, auditRecorded });
  } catch (error) {
    await recordFailure?.("request_failed");
    if (error instanceof Error && error.message === "setup") {
      return reply({ error: "Secure password management is not configured on the server." }, 503);
    }
    console.error("[comipro:password-reset]", { name: error instanceof Error ? error.name : "unknown" });
    return reply({ error: "Could not reset the password. Please retry." }, 503);
  }
}
