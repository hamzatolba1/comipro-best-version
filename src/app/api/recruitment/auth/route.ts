import { z } from "zod";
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
      } = await supabase.auth.getUser();
      if (user) {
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
        if (!error) scheduleRecruitmentAccountEmails();
        return error
          ? apiError(error.code === "23505" ? "conflict" : "failed", 400)
          : Response.json({ ok: true });
      }
      const { password, email, ...application } = registrationSchema.parse(
        body.payload,
      );
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: application.full_name, recruitment: application },
          emailRedirectTo: `${origin}/auth/callback?next=/recruitment/dashboard`,
        },
      });
      if (!error) scheduleRecruitmentAccountEmails();
      return error
        ? apiError(error.status === 429 ? "limit" : "conflict", 400)
        : Response.json({ ok: true });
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
  } catch {
    return apiError("invalid");
  }
}
