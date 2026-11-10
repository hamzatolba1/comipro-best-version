import { z } from "zod";
import { createPrivilegedClient } from "@/lib/supabase/admin";
import { ownMembershipSchema } from "@/lib/recruitment/membership";
import { portalDatabaseError, portalReply, portalRequestError } from "@/lib/opportunities/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { registrationSchema } from "@/lib/recruitment/domain";
import { scheduleRecruitmentAccountEmails } from "@/lib/recruitment/email";
import { guardRecruitment, apiError, readJson } from "@/lib/recruitment/server";
import { loadSettings } from "@/lib/recruitment/server";

export async function POST(request: Request) {
  const guard = await guardRecruitment(request, "auth", 5);
  if (guard) return guard;
  try {
    const body = z
      .object({
        action: z.enum([
          "register",
          "login",
          "recover",
          "logout",
          "change_password",
        ]),
        payload: z.unknown().optional(),
      })
      .strict()
      .parse(await readJson(request));
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!url || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
      return apiError("setup", 503);
    const supabase = await createClient();
    const origin = new URL(request.url).origin;
    if (body.action === "logout") {
      const { error } = await supabase.auth.signOut();
      return error ? apiError("failed", 503) : Response.json({ ok: true });
    }
    if (body.action === "register") {
      const { configured } = await loadSettings();
      if (!configured) return apiError("setup", 503);
      const {
        data: { user },
        error: identityError,
      } = await supabase.auth.getUser();
      if (identityError && identityError.name !== "AuthSessionMissingError" && (identityError.status === undefined || identityError.status === 0 || identityError.status >= 500)) {
        console.error("[comipro:membership-auth]", { stage: "identity", code: "auth_unavailable", status: identityError.status ?? null });
        return apiError("failed", 503);
      }
      if (user) {
        const { data: profile, error: profileError } = await supabase.from("profiles").select("blocked").eq("id", user.id).maybeSingle();
        if (profileError || !profile) {
          console.error("[comipro:membership-auth]", { stage: "profile", code: profileError?.code ?? "profile_missing" });
          return apiError("setup", 503);
        }
        if (profile.blocked) return apiError("credentials", 403);
        const application = registrationSchema
          .omit({ password: true, email: true })
          .parse(
            body.payload && typeof body.payload === "object"
              ? Object.fromEntries(
                  Object.entries(body.payload).filter(
                    ([key]) => key !== "email",
                  ),
                )
              : body.payload,
          );
        const { error } = await supabase.rpc("recruitment_apply", {
          application,
        });
        if (error) return portalDatabaseError(error);
        const { data: member, error: memberError } = await supabase.from("recruitment_members").select("user_id,status,created_at,approved_at").eq("user_id", user.id).single();
        if (memberError) return apiError("failed", 503);
        scheduleRecruitmentAccountEmails();
        return portalReply({ ok: true, authenticated: true, membership: ownMembershipSchema.parse(member) });
      }
      if (body.payload && typeof body.payload === "object" && !("password" in body.payload)) return apiError("expired", 401);
      const { password, email, ...application } = registrationSchema.parse(
        body.payload,
      );
      const privileged = createPrivilegedClient();
      const { data: registrationAllowed, error: registrationError } = await supabase.rpc("portal_registration_enabled");
      const { data: intakeAllowed, error: intakeError } = await supabase.rpc("portal_accepts_applications");
      if (registrationError || intakeError) {
        console.error("[comipro:membership-auth]", { stage: "intake_gate", code: registrationError?.code ?? intakeError?.code ?? "gate_unavailable" });
        return apiError("setup", 503);
      }
      if (!registrationAllowed || !intakeAllowed) return apiError("portal_closed", 403);
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: application.full_name, recruitment: application },
          emailRedirectTo: `${origin}/auth/callback?next=/recruitment/dashboard`,
        },
      });
      if (error?.status === 429) return apiError("limit", 429);
      if (error?.code === "user_already_exists" || error?.code === "email_exists") return portalReply({ ok: true, verifyOrLogin: true });
      if (error) {
        const code = error.code ?? "unknown";
        console.error("[comipro:membership-auth]", { stage: "signup", code, status: error.status ?? null });
        if (code === "email_address_invalid") return apiError("email_invalid", 400);
        if (error.status !== undefined && error.status >= 400 && error.status < 500) return apiError("invalid", 400);
        return apiError("failed", 503);
      }
      // Supabase can intentionally return an obfuscated user for an existing email.
      // Never report a saved membership based on signUp's error=null alone.
      if (!data.user || data.user.identities?.length === 0) return portalReply({ ok: true, verifyOrLogin: true });
      const { data: member, error: memberError } = await privileged.from("recruitment_members")
        .select("user_id,status,created_at,approved_at").eq("user_id", data.user.id).maybeSingle();
      if (memberError || !member) {
        console.error("[comipro:membership-auth]", { stage: "membership_row", code: memberError?.code ?? "row_missing" });
        return apiError("failed", 503);
      }
      scheduleRecruitmentAccountEmails();
      return portalReply({ ok: true, authenticated: !!data.session, verificationRequired: !data.session, membership: ownMembershipSchema.parse(member) });
    }
    if (body.action === "recover") {
      const { email } = z.object({ email: z.email() }).parse(body.payload);
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${origin}/auth/callback?next=/recruitment/reset-password`,
      });
      if (error?.status === 429) return apiError("limit", 429);
      if (error) return apiError("failed", 503);
      return Response.json({ ok: true });
    }
    if (body.action === "change_password") {
      const { password } = z
        .object({ password: z.string().min(12).max(128) })
        .strict()
        .parse(body.payload);
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return apiError("expired", 401);
      const { error } = await supabase.auth.updateUser({ password });
      return error ? apiError("failed", 400) : Response.json({ ok: true });
    }
    const { identifier, password } = z
      .object({
        identifier: z.string().trim().min(3).max(254),
        password: z.string().min(1).max(128),
      })
      .strict()
      .parse(body.payload);
    let email = identifier.toLowerCase();
    if (!email.includes("@")) {
      const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
      if (!key) return apiError("setup", 503);
      const privileged = createSupabaseClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data } = await privileged
        .from("recruitment_members")
        .select("email")
        .eq("username", email)
        .maybeSingle();
      // Unknown usernames receive the same authentication error as incorrect passwords.
      email = data?.email ?? "unknown-recruitment-account@example.invalid";
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error || !data.user) return apiError("credentials", 401);
    const { data: profile } = await supabase
      .from("profiles")
      .select("blocked")
      .eq("id", data.user.id)
      .maybeSingle();
    if (!profile || profile.blocked) {
      await supabase.auth.signOut();
      return apiError("credentials", 403);
    }
    return Response.json({ ok: true });
  } catch (error) {
    const failure = error as { name?: unknown; code?: unknown; status?: unknown; message?: unknown };
    const safeCode = typeof failure?.code === "string" && /^[a-z0-9_-]{1,64}$/i.test(failure.code) ? failure.code : "unclassified";
    const status = typeof failure?.status === "number" ? failure.status : null;
    console.error("[comipro:membership-auth]", { stage: "request", code: safeCode, status, name: typeof failure?.name === "string" ? failure.name : "unknown" });
    return portalRequestError(error);
  }
}
