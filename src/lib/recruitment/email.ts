import "server-only";
import { after } from "next/server";
import { createPrivilegedClient } from "@/lib/supabase/admin";
import { buildEmailPayload, emailConfiguration, emailPayloadSchema, sendEmailPayload } from "./email-domain";

export function scheduleRecruitmentAccountEmails() {
  if (!emailConfiguration(process.env).ready) return;
  after(async () => {
    try { await sendRecruitmentAccountEmails(); }
    catch { console.error("[comipro:email]", { code: "worker_unavailable" }); }
  });
}

export async function sendRecruitmentAccountEmails() {
  if (!emailConfiguration(process.env).ready) throw new Error("setup");
  const database = createPrivilegedClient();
  const { data: jobs, error } = await database.rpc("recruitment_claim_emails");
  if (error) throw new Error("queue_unavailable");
  let accepted = 0;
  let failed = 0;
  let skipped = 0;
  for (const job of jobs ?? []) {
    let payload;
    try {
      payload = job.provider_payload
        ? emailPayloadSchema.parse(job.provider_payload)
        : buildEmailPayload(job.template_data, process.env.SMTP_FROM!, process.env.NEXT_PUBLIC_SITE_URL!);
    } catch {
      const { data: recorded, error: recordError } = await database.rpc("finish_recruitment_email", { target: job.id, attempt: job.attempts, accepted_id: null, failure: "snapshot_invalid", retryable: false });
      if (recordError || recorded !== true) throw new Error("delivery_log_failed");
      failed++;
      continue;
    }
    // Persist the complete provider request before any send; retries use exactly that stored body.
    const { data: frozen, error: prepareError } = await database.rpc("prepare_recruitment_email", { target: job.id, attempt: job.attempts, payload });
    if (prepareError) throw new Error("delivery_log_failed");
    if (!frozen) { skipped++; continue; }
    const result = await sendEmailPayload(emailPayloadSchema.parse(frozen), process.env.RESEND_API_KEY!, job.id);
    const { data: recorded, error: recordError } = await database.rpc("finish_recruitment_email", {
      target: job.id, attempt: job.attempts, accepted_id: result.accepted ? result.providerId : null,
      failure: result.accepted ? null : result.code, retryable: !result.accepted && result.retryable,
    });
    if (recordError || recorded !== true) {
      // Leave a recoverable lease. Never turn an accepted request into a fresh, differently keyed send.
      console.error("[comipro:email]", { code: "delivery_log_failed" });
      throw new Error("delivery_log_failed");
    }
    if (result.accepted) accepted++; else failed++;
  }
  return { accepted, failed, skipped, processed: jobs?.length ?? 0 };
}
