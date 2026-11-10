import test from "node:test";
import assert from "node:assert/strict";
import { Webhook } from "svix";
import { buildEmailPayload, emailConfiguration, sendEmailPayload } from "../src/lib/recruitment/email-domain.ts";
import { verifyEmailWebhook } from "../src/lib/recruitment/email-webhook.ts";
import { JsonBodyError, readRequestText } from "../src/lib/security/json-body.ts";

const env = { NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "test-server-only", EMAIL_PROVIDER: "resend", RESEND_API_KEY: "test-provider-only", SMTP_FROM: "COMIPRO <accounts@example.invalid>", NEXT_PUBLIC_SITE_URL: "https://example.invalid" };
const snapshot = { version: 1, kind: "application_review", email: "applicant@example.invalid", full_name: "Applicant <script>", language: "fr", status: "information_requested", public_reply: "Please confirm <city> & country." };

test("email diagnostics name configuration gaps without returning credentials", () => {
  assert.equal(emailConfiguration({}).ready, false);
  assert.ok(emailConfiguration({}).missing.includes("RESEND_API_KEY"));
  assert.deepEqual(emailConfiguration(env), { ready: true, missing: [], invalid: [], deliveryTracking: false, provider: "resend" });
  assert.equal(JSON.stringify(emailConfiguration(env)).includes(env.RESEND_API_KEY), false);
  for (const site of ["javascript:alert(1)", "https://user:pass@example.invalid", "https://example.invalid/path", "https://example.invalid?token=private", "http://example.invalid"]) {
    assert.deepEqual(emailConfiguration({ ...env, NEXT_PUBLIC_SITE_URL: site }).invalid, ["NEXT_PUBLIC_SITE_URL"]);
  }
  assert.equal(emailConfiguration({ ...env, SMTP_FROM: "test@example.invalid\r\nBcc: private@example.invalid" }).ready, false);
});

test("localized email snapshots escape applicant text and keep activation distinct", () => {
  const payload = buildEmailPayload(snapshot, env.SMTP_FROM, env.NEXT_PUBLIC_SITE_URL);
  assert.match(payload.html, /Applicant &lt;script&gt;/);
  assert.match(payload.html, /&lt;city&gt; &amp;/);
  assert.doesNotMatch(payload.html, /<script>/);
  assert.match(payload.html, /Informations complémentaires/);
  assert.match(buildEmailPayload({ ...snapshot, language: "ar" }, env.SMTP_FROM, env.NEXT_PUBLIC_SITE_URL).html, /dir="rtl"/);
  for (const kind of ["registration", "application_received", "approved"]) assert.ok(buildEmailPayload({ ...snapshot, kind }, env.SMTP_FROM, env.NEXT_PUBLIC_SITE_URL).subject.length);
  assert.throws(() => buildEmailPayload({ ...snapshot, internal_notes: "staff only" }, env.SMTP_FROM, env.NEXT_PUBLIC_SITE_URL));
});

test("provider sends are stable and acceptance requires a valid provider id", async () => {
  const payload = buildEmailPayload(snapshot, env.SMTP_FROM, env.NEXT_PUBLIC_SITE_URL);
  const requests: RequestInit[] = [];
  const fetcher: typeof fetch = async (_url, options) => { requests.push(options!); return Response.json({ id: "provider_id_1" }); };
  assert.deepEqual(await sendEmailPayload(payload, "test-only", "job-1", fetcher), { accepted: true, providerId: "provider_id_1" });
  await sendEmailPayload(payload, "test-only", "job-1", fetcher);
  assert.equal(requests[0].body, requests[1].body);
  assert.equal(new Headers(requests[0].headers).get("Idempotency-Key"), "recruitment-job-1");
  assert.deepEqual(await sendEmailPayload(payload, "test-only", "job-1", async () => Response.json({})), { accepted: false, code: "provider_invalid_response", retryable: true });
  for (const [status, retryable] of [[429, true], [500, true], [403, true], [422, false], [409, false]] as const) {
    assert.deepEqual(await sendEmailPayload(payload, "test-only", "job-1", async () => Response.json({ error: "private provider body" }, { status })), { accepted: false, code: `provider_http_${status}`, retryable });
  }
  assert.deepEqual(await sendEmailPayload(payload, "test-only", "job-1", async () => { throw Error("private socket data"); }), { accepted: false, code: "provider_unavailable", retryable: true });
});

test("webhooks verify raw bytes, signature timestamp and expected event fields", () => {
  const secret = `whsec_${Buffer.from("local-webhook-test-secret-only").toString("base64")}`;
  const webhook = new Webhook(secret);
  const now = new Date();
  const raw = JSON.stringify({ type: "email.delivered", created_at: now.toISOString(), data: { email_id: "provider_id_1", to: ["not-retained@example.invalid"] } });
  const headers = new Headers({ "svix-id": "msg_test1", "svix-timestamp": String(Math.floor(now.getTime() / 1000)), "svix-signature": webhook.sign("msg_test1", now, raw) });
  assert.deepEqual(verifyEmailWebhook(raw, headers, secret), { event_id: "msg_test1", provider_id: "provider_id_1", event_type: "email.delivered", occurred_at: now.toISOString() });
  assert.throws(() => verifyEmailWebhook(raw + " ", headers, secret));
  assert.throws(() => verifyEmailWebhook(raw, new Headers(), secret));
  const old = new Date(Date.now() - 600_000);
  headers.set("svix-timestamp", String(Math.floor(old.getTime() / 1000)));
  headers.set("svix-signature", webhook.sign("msg_test1", old, raw));
  assert.throws(() => verifyEmailWebhook(raw, headers, secret));
});

test("webhook raw-body reader preserves bytes and limits streamed size", async () => {
  const raw = '{ "type": "email.sent" }\n';
  assert.equal(await readRequestText(new Request("https://example.invalid", { method: "POST", body: raw })), raw);
  await assert.rejects(readRequestText(new Request("https://example.invalid", { method: "POST", body: "123456" }), 5), (error) => error instanceof JsonBodyError && error.status === 413);
});
