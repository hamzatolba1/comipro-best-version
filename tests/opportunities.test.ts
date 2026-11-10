import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { acceptsApplications, closedPortal, portalApplicationSchema, portalContentSchema } from "../src/lib/opportunities/domain.ts";
import { hasPermission } from "../src/lib/auth/permissions.ts";

test("portal schemas and capabilities fail closed", () => {
  assert.equal(acceptsApplications(closedPortal), false);
  assert.equal(acceptsApplications({ ...closedPortal, open: true, accept_applications: true }), true);
  assert.equal(acceptsApplications({ ...closedPortal, open: true, accept_applications: true, maintenance: true }), false);
  assert.equal(hasPermission("admin", [], "orders.manage"), false);
  assert.equal(hasPermission("admin", ["email.manage"], "orders.manage"), false);
  assert.equal(hasPermission("admin", ["platform.manage"], "portal.settings.manage"), false);
  assert.equal(hasPermission("recruitment_manager", ["platform.manage"], "orders.manage", true), false);
  assert.equal(portalApplicationSchema.safeParse({ role: "super_admin" }).success, false);
  assert.equal(portalContentSchema.safeParse({ kind: "resource", title: { fr: "Test", ar: "Test" }, body: { fr: "Test", ar: "Test" }, visibility: "public", status: "published", file_path: "11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222.pdf" }).success, false);
});

test("opportunities persist without email delivery and enforce the full lifecycle", async (t) => {
  const db = new PGlite({ extensions: { pgcrypto } });
  const owner = "d005c4e6-fef7-42d7-92a5-02f56e4572d5";
  const admin = "68de1054-9c86-4ab7-a0a7-2482a5c63731";
  const applicant = "45292f3c-fe02-44d1-a9fb-c4050ecafff6";
  const other = "bc772681-30d7-4dc6-a53d-f16957c7792e";
  const manager = "0fbf81a0-6c21-4c11-bfb7-d8c0f6905794";
  const payload = { full_name: "Portal Applicant", email: "applicant@example.invalid", phone: "+12025550123", city: "Rabat", country: "Morocco", username: "portal_applicant", membership_number: "", message: "Application integration test", language: "fr", consent: true };
  let reference: string;
  async function as(role: string, id = "") {
    await db.exec(`reset role;set role ${role}`);
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]);
  }
  async function configure(changes: Record<string, unknown>) {
    await as("authenticated", owner);
    const row = (await db.query<{ content: { portal: Record<string, unknown> }; updated_at: string }>("select content,updated_at from recruitment_settings")).rows[0];
    await db.query("select save_portal_configuration($1,$2)", [row.updated_at, { ...row.content.portal, ...changes }]);
  }
  try {
    await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
      create schema auth;create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb,email_confirmed_at timestamptz);
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      grant usage on schema auth to anon,authenticated,service_role;grant execute on function auth.uid() to anon,authenticated,service_role;
      create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
      create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);alter table storage.objects enable row level security;
      grant usage on schema storage to anon,authenticated,service_role;grant select,insert,delete on storage.objects to anon,authenticated,service_role;`);
    for (const file of ["supabase_schema.sql", "database/migrations/20260722_platform_hardening.sql", "database/migrations/20261013_recruitment.sql", "database/migrations/20261014_comipro_security_and_recruitment_media.sql", "database/migrations/20261015_public_recruitment_applications.sql", "database/migrations/20261018_order_integrity.sql", "database/migrations/20261018_realtime_operations.sql", "database/migrations/20261018_recruitment_module_access.sql", "database/migrations/20261018_release_alignment.sql", "database/migrations/20261019_recruitment_rbac.sql", "database/migrations/20261019_public_form_operations.sql"])
      await db.exec(readFileSync(file, "utf8"));
    for (const [id, email] of [[owner, "ettolbahamza2@gmail.com"], [admin, "admin@example.invalid"], [applicant, payload.email], [other, "other@example.invalid"], [manager, "manager@example.invalid"]])
      await db.query("insert into auth.users values($1,$2,'{}',now())", [id, email]);
    await db.query("update profiles set role=case when id=$1 then 'super_admin' when id=$2 then 'admin' else 'recruitment_manager' end where id=any($3::uuid[])", [owner, admin, [owner, admin, manager]]);
    await db.exec(readFileSync("database/migrations/20261023_opportunities_portal.sql", "utf8"));
    await db.exec(readFileSync("database/migrations/20261023_recruitment_email_delivery.sql", "utf8"));
    await t.test("closed portal rejects public applications and direct registration bypasses", async () => {
      await as("service_role");
      await assert.rejects(db.query("select submit_portal_application(repeat('a',64),repeat('b',64),repeat('c',64),$1)", [payload]), /portal_closed/);
      await as("authenticated", applicant);
      await assert.rejects(db.query("select recruitment_apply($1)", [payload]), /portal_closed/);
      await as("postgres");
      await assert.rejects(db.query("insert into auth.users values(gen_random_uuid(),'bypass@example.invalid',$1,now())", [{ recruitment: payload }]), /portal_closed/);
    });
    await t.test("only delegated portal control can open the portal and writes are audited", async () => {
      await as("authenticated", admin);
      assert.equal((await db.query<{ ok: boolean }>("select has_permission('portal.settings.manage') as ok")).rows[0].ok, false);
      await assert.rejects(db.query("update recruitment_settings set content=jsonb_set(content,'{portal,open}','true')"), /portal_settings_required/);
      await configure({ open: true, accept_applications: true, registration_enabled: true, privacy_contact: "privacy@example.invalid" });
      assert.equal((await db.query("select * from admin_activity_logs where action='portal.settings_update'")).rows.length, 1);
    });
    await t.test("application persists and retries do not duplicate records, messages or mail jobs", async () => {
      await as("service_role");
      reference = (await db.query<{ id: string }>("select submit_portal_application(repeat('a',64),repeat('b',64),repeat('c',64),$1) as id", [payload])).rows[0].id;
      assert.equal((await db.query<{ id: string }>("select submit_portal_application(repeat('a',64),repeat('b',64),repeat('c',64),$1) as id", [payload])).rows[0].id, reference);
      await assert.rejects(db.query("select submit_portal_application(repeat('a',64),repeat('b',64),repeat('d',64),$1)", [payload]), /submission_conflict/);
      assert.equal((await db.query("select * from portal_applications")).rows.length, 1);
      assert.equal((await db.query("select * from recruitment_email_outbox")).rows.length, 1);
      const status = (await db.query<{ value: Record<string, unknown> }>("select portal_application_status(repeat('b',64)) as value")).rows[0].value;
      assert.equal(status.status, "pending"); assert.equal("email" in status, false); assert.equal("internal_notes" in status, false);
      assert.equal((await db.query<{ value: unknown }>("select portal_application_status(repeat('e',64)) as value")).rows[0].value, null);
    });
    await t.test("clients cannot read or decide applications; managers need an explicit write grant", async () => {
      await as("authenticated", applicant);
      assert.equal((await db.query("select * from portal_applications")).rows.length, 0);
      await assert.rejects(db.query("select review_portal_application($1,'pending','approved','','')", [reference]), /access_denied/);
      await as("authenticated", manager);
      assert.equal((await db.query("select * from portal_applications")).rows.length, 1);
      await assert.rejects(db.query("select review_portal_application($1,'pending','approved','','')", [reference]), /access_denied/);
      await as("authenticated", owner);
      await db.query("select change_account_access($1,'recruitment_manager',false,false,'recruitment_manager',false,true)", [manager]);
      await as("authenticated", manager);
      await db.query("select review_portal_application($1,'pending','reviewing','In review','Internal only')", [reference]);
      await assert.rejects(db.query("select review_portal_application($1,'pending','approved','','')", [reference]), /status_conflict/);
    });
    await t.test("approval cannot activate the wrong or unverified identity", async () => {
      await as("authenticated", owner);
      await db.query("select review_portal_application($1,'reviewing','approved','Welcome','Internal only')", [reference]);
      await as("authenticated", other);
      await assert.rejects(db.query("select claim_portal_application(repeat('b',64))"), /verified_account_required/);
      await as("postgres"); await db.query("update auth.users set email_confirmed_at=null where id=$1", [applicant]);
      await as("authenticated", applicant);
      await assert.rejects(db.query("select claim_portal_application(repeat('b',64))"), /verified_account_required/);
      await as("postgres"); await db.query("update auth.users set email_confirmed_at=now() where id=$1", [applicant]);
      await as("authenticated", applicant);
      await db.query("select claim_portal_application(repeat('b',64))");
      await db.query("select claim_portal_application(repeat('b',64))");
      assert.equal((await db.query("select * from recruitment_members")).rows.length, 1);
      assert.equal((await db.query<{ role: string }>("select role from profiles where id=$1", [applicant])).rows[0].role, "client");
    });
    await t.test("draft and private content remain inaccessible to visitors and other clients", async () => {
      await as("authenticated", owner);
      for (const [status, visibility] of [["draft", "public"], ["published", "public"], ["published", "members"]])
        await db.query("select save_portal_content(null,null,$1)", [{ kind: "opportunity", title: { fr: "Opportunity", ar: "Opportunity" }, body: { fr: "Verified publication", ar: "Verified publication" }, visibility, status, file_path: "" }]);
      await as("anon");
      assert.equal((await db.query("select * from portal_contents")).rows.length, 1);
      await assert.rejects(db.query("select * from portal_applications"), /permission denied/);
      await as("authenticated", other);
      assert.equal((await db.query("select * from portal_contents")).rows.length, 1);
      await as("authenticated", applicant);
      assert.equal((await db.query("select * from portal_contents")).rows.length, 2);
      await assert.rejects(db.query("select save_portal_content(null,null,'{}')"), /access_denied/);
    });
    await t.test("maintenance and closure are enforced without deleting existing memberships", async () => {
      await configure({ maintenance: true });
      await as("service_role");
      await assert.rejects(db.query("select submit_portal_application(repeat('d',64),repeat('e',64),repeat('f',64),$1)", [payload]), /portal_closed/);
      await as("authenticated", applicant);
      assert.equal((await db.query("select * from portal_contents")).rows.length, 1);
      assert.equal((await db.query("select * from recruitment_members")).rows.length, 1);
      await configure({ maintenance: false });
      await as("authenticated", applicant);
      assert.equal((await db.query("select * from portal_contents")).rows.length, 2);
    });
    await t.test("grants are explicit, revocable and never broaden on repeat migration", async () => {
      await as("authenticated", owner);
      await db.query("select set_account_permissions($1,array['platform.manage'],array['email.manage'])", [admin]);
      await as("authenticated", admin);
      assert.equal((await db.query("select * from portal_applications")).rows.length, 0);
      assert.equal((await db.query<{ ok: boolean }>("select has_permission('email.manage') as ok")).rows[0].ok, true);
      await as("postgres"); await db.exec(readFileSync("database/migrations/20261023_opportunities_portal.sql", "utf8"));
      await as("authenticated", admin);
      assert.equal((await db.query<{ ok: boolean }>("select has_permission('recruitment.read') as ok")).rows[0].ok, false);
      await as("authenticated", owner); await db.query("select set_account_permissions($1,array['email.manage'],'{}')", [admin]);
      await as("authenticated", admin);
      assert.equal((await db.query<{ ok: boolean }>("select has_permission('email.manage') as ok")).rows[0].ok, false);
    });
    await t.test("referral saves preserve current portal controls and reject injected configuration", async () => {
      await as("authenticated", owner);
      const row = (await db.query<{ content: Record<string, unknown> }>("select content from recruitment_settings")).rows[0];
      const { portal, ...referral } = row.content;
      await db.query("select save_referral_configuration($1)", [{ ...referral, platform_name: "COMIPRO" }]);
      assert.deepEqual((await db.query<{ content: Record<string, unknown> }>("select content from recruitment_settings")).rows[0].content.portal, portal);
      await assert.rejects(db.query("select save_referral_configuration($1)", [{ ...referral, portal }]), /invalid_settings/);
    });
    await t.test("email snapshots, retries, delivery events and private queue boundaries are enforced", async () => {
      await as("authenticated", applicant);
      assert.equal((await db.query("select id from recruitment_email_outbox")).rows.length, 0);
      await assert.rejects(db.query("select recruitment_claim_emails()"), /permission denied/);
      await as("authenticated", manager);
      assert.equal((await db.query("select id from recruitment_email_outbox")).rows.length, 0);
      await assert.rejects(db.query("select record_recruitment_email_event('forged','provider_1','email.delivered',now())"), /permission denied/);
      await as("authenticated", owner);
      assert.ok((await db.query("select id from recruitment_email_outbox")).rows.length > 0);
      await assert.rejects(db.query("select template_data from recruitment_email_outbox"), /permission denied/);
      await as("service_role");
      type Job = { id: string; kind: string; attempts: number; template_data: { status: string }; provider_payload: unknown };
      const jobs = (await db.query<Job>("select * from recruitment_claim_emails()")).rows;
      assert.equal(jobs.length, 4);
      assert.equal((await db.query("select * from recruitment_claim_emails()")).rows.length, 0);
      const first = jobs.find((job) => job.kind === "application_received")!;
      assert.equal(first.template_data.status, "pending");
      const message = { from: "accounts@example.invalid", to: payload.email, subject: "Test", html: "<p>Test</p>" };
      await db.query("select prepare_recruitment_email($1,$2,$3)", [first.id, first.attempts, message]);
      await db.query("select finish_recruitment_email($1,$2,null,'provider_unavailable',true)", [first.id, first.attempts]);
      await db.query("update recruitment_email_outbox set next_attempt_at=now() where id=$1", [first.id]);
      const retry = (await db.query<Job>("select * from recruitment_claim_emails()")).rows[0];
      assert.equal(retry.id, first.id); assert.equal(retry.attempts, 2);
      const frozen = (await db.query<{ value: unknown }>("select prepare_recruitment_email($1,$2,$3) as value", [retry.id, retry.attempts, { ...message, subject: "Changed template" }])).rows[0].value;
      assert.deepEqual(frozen, message);
      await assert.rejects(db.query("update recruitment_email_outbox set provider_payload='{}' where id=$1", [first.id]), /immutable_email_payload/);
      assert.equal((await db.query<{ value: boolean }>("select finish_recruitment_email($1,1,'wrong_lease',null,false) as value", [first.id])).rows[0].value, false);
      // Webhooks can arrive before the provider response has been recorded.
      await db.query("select record_recruitment_email_event('event_delivery','provider_1','email.delivered','2026-10-23T10:00:00Z')");
      await db.query("select finish_recruitment_email($1,2,'provider_1',null,false)", [first.id]);
      await db.query("select record_recruitment_email_event('event_delivery','provider_1','email.delivered','2026-10-23T10:00:00Z')");
      await db.query("select record_recruitment_email_event('event_old_sent','provider_1','email.sent','2026-10-23T09:00:00Z')");
      assert.equal((await db.query<{ delivery_status: string }>("select delivery_status from recruitment_email_outbox where id=$1", [first.id])).rows[0].delivery_status, "delivered");
      assert.equal((await db.query("select * from recruitment_email_events where event_id='event_delivery'")).rows.length, 1);
      await assert.rejects(db.query("select record_recruitment_email_event('event_delivery','provider_other','email.delivered','2026-10-23T10:00:00Z')"), /event_conflict/);
      await db.query("select record_recruitment_email_event('event_complaint','provider_1','email.complained','2026-10-23T11:00:00Z')");
      assert.equal((await db.query<{ delivery_status: string }>("select delivery_status from recruitment_email_outbox where id=$1", [first.id])).rows[0].delivery_status, "complained");
      const memberJob = jobs.find((job) => job.kind === "approved")!;
      await as("postgres"); await db.query("update auth.users set email='new@example.invalid' where id=$1", [applicant]);
      await as("service_role");
      assert.equal((await db.query<{ value: unknown }>("select prepare_recruitment_email($1,$2,$3) as value", [memberJob.id, memberJob.attempts, message])).rows[0].value, null);
      assert.equal((await db.query<{ delivery_status: string }>("select delivery_status from recruitment_email_outbox where id=$1", [memberJob.id])).rows[0].delivery_status, "cancelled");
      const expired = jobs.find((job) => job.kind === "application_review")!;
      await db.query("update recruitment_email_outbox set first_attempt_at=now()-interval '24 hours',processing_started_at=now()-interval '10 minutes' where id=$1", [expired.id]);
      await db.query("select * from recruitment_claim_emails()");
      await as("authenticated", owner);
      await assert.rejects(db.query("select retry_recruitment_email($1,1)", [expired.id]), /retry_unavailable/);
      const bounded = jobs.find((job) => job.kind === "application_review" && job.id !== expired.id)!;
      await as("service_role");
      await db.query("select finish_recruitment_email($1,1,null,'provider_unavailable',true)", [bounded.id]);
      await as("authenticated", manager);
      await assert.rejects(db.query("select retry_recruitment_email($1,1)", [bounded.id]), /access_denied/);
      for (let attempt = 2; attempt <= 5; attempt++) {
        await as("authenticated", owner);
        await db.query("select retry_recruitment_email($1,$2)", [bounded.id, attempt - 1]);
        await as("service_role");
        const next = (await db.query<Job>("select * from recruitment_claim_emails()")).rows[0];
        assert.equal(next.id, bounded.id); assert.equal(next.attempts, attempt);
        await db.query("select finish_recruitment_email($1,$2,null,'provider_unavailable',true)", [bounded.id, attempt]);
      }
      assert.equal((await db.query("select * from recruitment_claim_emails()")).rows.length, 0);
      await as("authenticated", owner);
      await assert.rejects(db.query("select retry_recruitment_email($1,5)", [bounded.id]), /retry_unavailable/);
      await as("postgres");
      const legacySent = (await db.query<{ id: string }>("insert into recruitment_email_outbox(member_id,kind,status) values($1,'registration','sent') returning id", [applicant])).rows[0].id;
      await db.exec(readFileSync("database/migrations/20261023_recruitment_email_delivery.sql", "utf8"));
      assert.deepEqual((await db.query<{ provider_payload: unknown }>("select provider_payload from recruitment_email_outbox where id=$1", [first.id])).rows[0].provider_payload, message);
      assert.deepEqual((await db.query("select status,delivery_status,terminal from recruitment_email_outbox where id=$1", [legacySent])).rows[0], { status: "sent", delivery_status: "unknown", terminal: true });
    });
  } finally { await db.close(); }
});
