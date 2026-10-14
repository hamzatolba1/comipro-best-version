import "server-only";
import { createClient } from "@supabase/supabase-js";
import { recruitmentText } from "./content";
import { after } from "next/server";

export function scheduleRecruitmentAccountEmails() {
  if (
    process.env.EMAIL_PROVIDER !== "resend" ||
    !process.env.RESEND_API_KEY ||
    !process.env.SMTP_FROM ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  )
    return;
  after(async () => {
    try {
      await sendRecruitmentAccountEmails();
    } catch {
      /* The durable outbox remains available for a retry. */
    }
  });
}

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
}
export async function sendRecruitmentAccountEmails() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const provider = process.env.EMAIL_PROVIDER;
  const apiKey = process.env.RESEND_API_KEY;
  const sender = process.env.SMTP_FROM;
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (!url || !key || provider !== "resend" || !apiKey || !sender || !site)
    throw new Error("setup");
  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: jobs, error } = await supabase.rpc("recruitment_claim_emails");
  if (error) throw new Error("failed");
  let sent = 0;
  for (const job of jobs ?? []) {
    const { data: member } = await supabase
      .from("recruitment_members")
      .select("email,full_name,language,status")
      .eq("user_id", job.member_id)
      .single();
    try {
      if (!member) throw new Error("member_unavailable");
      const lang = member.language === "ar" ? "ar" : "fr";
      const t = recruitmentText[lang];
      const approved = job.kind === "approved";
      const subject = approved
        ? lang === "ar"
          ? "تم قبول طلب عضويتك"
          : "Votre adhésion est approuvée"
        : t.pending;
      const message = approved
        ? lang === "ar"
          ? "تم تفعيل حسابك. يمكنك تسجيل الدخول ومشاركة رابطك الشخصي."
          : "Votre compte est activé. Connectez-vous pour partager votre lien personnel."
        : t.registered;
      const html = `<!doctype html><html lang="${lang}" dir="${lang === "ar" ? "rtl" : "ltr"}"><body style="margin:0;background:#13151a;color:#f4f5f7;font-family:Arial,sans-serif"><main style="max-width:560px;margin:auto;padding:40px 24px"><p style="color:#55dc9a">${escapeHtml(t.independent)}</p><h1 style="font-size:26px">${escapeHtml(subject)}</h1><p>${escapeHtml(member.full_name)}</p><p style="line-height:1.8">${escapeHtml(message)}</p><a style="display:inline-block;padding:14px 20px;background:#1f8a4b;color:white;text-decoration:none;border-radius:6px" href="${escapeHtml(new URL("/recruitment/login", site).href)}">${escapeHtml(t.login)}</a></main></body></html>`;
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "Idempotency-Key": `recruitment-${job.id}`,
        },
        body: JSON.stringify({ from: sender, to: member.email, subject, html }),
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw new Error(`provider_http_${response.status}`);
      const { error: updateError } = await supabase
        .from("recruitment_email_outbox")
        .update({
          status: "sent",
          sent_at: new Date().toISOString(),
          last_error: null,
        })
        .eq("id", job.id);
      if (updateError) throw new Error("delivery_log_failed");
      sent++;
    } catch (e) {
      await supabase
        .from("recruitment_email_outbox")
        .update({
          status: "failed",
          last_error:
            e instanceof Error &&
            /^(provider_http_\d+|member_unavailable|delivery_log_failed)$/.test(
              e.message,
            )
              ? e.message
              : "delivery_failed",
          next_attempt_at: new Date(
            Date.now() + Math.min(3600000, 60000 * 2 ** job.attempts),
          ).toISOString(),
        })
        .eq("id", job.id);
    }
  }
  return { sent, processed: jobs?.length ?? 0 };
}
