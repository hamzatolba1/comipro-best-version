import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { membershipView, type MembershipSnapshot } from "../src/lib/recruitment/membership.ts";
import { applicationSchema } from "../src/lib/recruitment/applications.ts";
import { registrationSchema } from "../src/lib/recruitment/domain.ts";

test("membership messages use actual state and never infer submission from page access", () => {
  const initial: MembershipSnapshot = { authenticated: true, email: "test@example.invalid", membership: null, error: null };
  assert.equal(membershipView(initial, false), "none");
  assert.equal(membershipView(initial, true), "loading");
  assert.equal(membershipView({ ...initial, error: "unavailable" }, false), "unavailable");
  for (const status of ["pending", "active", "rejected", "suspended"] as const) assert.equal(membershipView({ ...initial, membership: { user_id: "10000000-0000-4000-8000-000000000001", status, created_at: new Date().toISOString(), approved_at: null } }, false), status);
  assert.equal(registrationSchema.safeParse({ role: "super_admin" }).success, false);
  assert.equal(applicationSchema.safeParse({ membership_number: "MEMBER-001" }).success, false);
});

test("careers and membership stay isolated through current migrations and database permissions", async (t) => {
  const db = new PGlite({ extensions: { pgcrypto } });
  const owner = "10000000-0000-4000-8000-000000000001";
  const reviewer = "10000000-0000-4000-8000-000000000002";
  const manager = "10000000-0000-4000-8000-000000000003";
  const client = "10000000-0000-4000-8000-000000000004";
  const other = "10000000-0000-4000-8000-000000000005";
  const broad = "10000000-0000-4000-8000-000000000006";
  const careerAdmin = "10000000-0000-4000-8000-000000000007";
  const unverified = "10000000-0000-4000-8000-000000000008";
  const application = { full_name: "Member Applicant", username: "member_applicant", city: "Rabat", phone: "+212612345678", membership_number: "MEMBER-001", language: "fr" };
  let careerReference: string;
  let lead: string;
  async function as(role: string, id = "") { await db.exec(`reset role;set role ${role}`); await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]); }
  const count = async (table: string) => (await db.query<{ total: number }>(`select count(*)::integer as total from ${table}`)).rows[0].total;
  try {
    await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
      create schema auth;create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb,email_confirmed_at timestamptz);
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      grant usage on schema auth to anon,authenticated,service_role;grant execute on function auth.uid() to anon,authenticated,service_role;
      create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
      create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);alter table storage.objects enable row level security;
      grant usage on schema storage to anon,authenticated,service_role;grant select,insert,delete on storage.objects to anon,authenticated,service_role;`);
    const files = ["supabase_schema.sql", "database/migrations/20260722_platform_hardening.sql", "database/migrations/20261013_recruitment.sql", "database/migrations/20261014_comipro_security_and_recruitment_media.sql", "database/migrations/20261015_public_recruitment_applications.sql", "database/migrations/20261018_order_integrity.sql", "database/migrations/20261018_realtime_operations.sql", "database/migrations/20261018_recruitment_module_access.sql", "database/migrations/20261018_release_alignment.sql", "database/migrations/20261019_recruitment_rbac.sql", "database/migrations/20261019_public_form_operations.sql"];
    for (const file of files) await db.exec(readFileSync(file, "utf8"));
    for (const id of [owner, reviewer, manager, client, other, broad, careerAdmin, unverified]) await db.query("insert into auth.users values($1,$2,'{}',$3)", [id, `${id}@example.invalid`, id === unverified ? null : new Date()]);
    await db.query("update profiles set role='super_admin' where id=$1", [owner]);
    await db.query("update profiles set role='admin' where id=$1", [broad]);
    await db.query("update profiles set role='recruitment_manager',recruitment_can_update=true where id=$1", [reviewer]);
    for (const file of ["20261023_opportunities_portal.sql", "20261023_recruitment_email_delivery.sql", "20261023_workflow_separation.sql", "20261024_membership_intake_manual_approval.sql", "20261024_membership_number_on_approval.sql"]) await db.exec(readFileSync(`database/migrations/${file}`, "utf8"));
    await db.query("update profiles set role='admin' where id=any($1::uuid[])", [[manager, careerAdmin]]);
    await as("authenticated", owner);
    await db.query("select set_account_permissions($1,'{}',array['members.read','members.update'])", [manager]);
    await db.query("select set_account_permissions($1,'{}',array['recruitment.read','recruitment.update'])", [careerAdmin]);
    const config = (await db.query<{ content: { portal: Record<string, unknown> }; updated_at: string }>("select content,updated_at from recruitment_settings")).rows[0];
    await db.query("select save_portal_configuration($1,$2)", [config.updated_at, { ...config.content.portal, open: true, accept_applications: true, registration_enabled: true, privacy_contact: "privacy@example.invalid" }]);

    await t.test("public career submissions need no account or email and never create membership", async () => {
      await as("anon");
      await assert.rejects(db.query("select submit_recruitment_application(repeat('a',64),repeat('b',64),'{}')"), /permission denied/);
      await as("service_role");
      const details = { full_name: "Career Applicant", phone: "+212612345678", city: "Rabat", category: "digital", experience: "", motivation: "", consent: true, consent_version: "test-v1", consent_text: "Explicit consent", language: "ar", role: "super_admin" };
      careerReference = (await db.query<{ id: string }>("select submit_recruitment_application(repeat('a',64),repeat('b',64),$1) as id", [details])).rows[0].id;
      assert.equal((await db.query<{ id: string }>("select submit_recruitment_application(repeat('a',64),repeat('b',64),$1) as id", [details])).rows[0].id, careerReference);
      assert.equal(await count("recruitment_members"), 0);
      assert.equal(await count("portal_applications"), 0);
      assert.equal(await count("recruitment_email_outbox"), 0);
      assert.deepEqual((await db.query("select email,status,language from recruitment_applications where id=$1", [careerReference])).rows[0], { email: "", status: "new", language: "ar" });
      await as("postgres"); assert.equal(await count("auth.users"), 8);
    });
    await t.test("opening or reading the membership state creates nothing; explicit authenticated submit is idempotent", async () => {
      await as("authenticated", client);
      assert.equal(await count("recruitment_members"), 0);
      await as("anon");
      await assert.rejects(db.query("select recruitment_apply($1)", [application]), /permission denied|access_denied/);
      await as("authenticated", client);
      await assert.rejects(db.query("select recruitment_apply($1)", [{ ...application, membership_number: "!" }]), /invalid_membership_number/);
      await db.query("select recruitment_apply($1)", [{ ...application, email: "forged@example.invalid", user_id: other, status: "active", role: "super_admin" }]);
      await db.query("select recruitment_apply($1)", [application]);
      assert.deepEqual((await db.query("select user_id,status,email,membership_number from recruitment_members")).rows[0], { user_id: client, status: "pending", email: `${client}@example.invalid`, membership_number: "MEMBER-001" });
      assert.equal((await db.query<{ active: boolean }>("select recruitment_active(auth.uid()) as active")).rows[0].active, false);
      await assert.rejects(db.query("select recruitment_apply($1)", [{ ...application, city: "Changed" }]), /membership_conflict/);
      await as("service_role"); assert.equal(await count("recruitment_email_outbox"), 1);
      await as("authenticated", other);
      assert.equal(await count("recruitment_members"), 0);
      await assert.rejects(db.query("select recruitment_apply($1)", [{ ...application, username: "other_member" }]), /unique/);
    });
    await t.test("new-account registration keeps manual approval and ignores metadata privileges", async () => {
      await as("postgres");
      await db.query("insert into auth.users values($1,'new-member@example.invalid',$2,now())", ["10000000-0000-4000-8000-000000000009", { role: "super_admin", recruitment: { ...application, username: "new_member", membership_number: "", status: "active" } }]);
      assert.equal((await db.query<{ role: string }>("select role from profiles where id='10000000-0000-4000-8000-000000000009'")).rows[0].role, "client");
      assert.equal((await db.query<{ status: string }>("select status from recruitment_members where user_id='10000000-0000-4000-8000-000000000009'")).rows[0].status, "pending");
      assert.equal((await db.query<{ membership_number: string | null }>("select membership_number from recruitment_members where user_id='10000000-0000-4000-8000-000000000009'")).rows[0].membership_number, null);
    });
    await t.test("career reviewers cannot manage members, referral data, accounts or grants", async () => {
      for (const actor of [reviewer, careerAdmin]) {
        await as("authenticated", actor);
        assert.equal(await count("recruitment_applications"), 1);
        assert.equal(await count("recruitment_members"), 0);
        assert.equal(await count("recruitment_leads"), 0);
        await assert.rejects(db.query("select recruitment_review($1,'active','Checked membership')", [client]), /access_denied/);
        await assert.rejects(db.query("select review_portal_application(gen_random_uuid(),'pending','approved','','')"), /access_denied/);
        await assert.rejects(db.query("select set_account_permissions($1,'{}',array['platform.manage'])", [actor]), /access_denied/);
        assert.equal((await db.query<{ allowed: boolean }>("select is_admin() as allowed")).rows[0].allowed, false);
      }
      await db.query("select update_recruitment_application($1,'new','reviewing','Reviewed')", [careerReference]);
    });
    await t.test("membership managers cannot read or update career applications or grant roles", async () => {
      await as("authenticated", manager);
      assert.equal(await count("recruitment_applications"), 0);
      assert.equal(await count("recruitment_members"), 2);
      await assert.rejects(db.query("select update_recruitment_application($1,'reviewing','accepted','')", [careerReference]), /unauthorized/);
      await assert.rejects(db.query("select change_account_access($1,'client',false,false,'admin',false,false)", [client]), /access_denied/);
      assert.equal((await db.query<{ allowed: boolean }>("select is_admin() as allowed")).rows[0].allowed, false);
      await assert.rejects(db.query("select review_membership_request($1,'pending','active','Membership manually verified','MEMBER-010')", ["10000000-0000-4000-8000-000000000009"]), /access_denied/);
      await as("authenticated", owner);
      await db.query("select review_membership_request($1,'pending','active','Membership manually verified','MEMBER-009')", ["10000000-0000-4000-8000-000000000009"]);
      assert.deepEqual((await db.query("select status,membership_number from recruitment_members where user_id='10000000-0000-4000-8000-000000000009'")).rows[0], { status: "active", membership_number: "MEMBER-009" });
      await as("authenticated", manager);
      await assert.rejects(db.query("select review_membership_request($1,'pending','active','Membership manually verified')", [client]), /access_denied/);
      await as("authenticated", owner);
      await db.query("select review_membership_request($1,'pending','active','Membership manually verified','MEMBER-001')", [client]);
      await assert.rejects(db.query("select review_membership_request($1,'pending','rejected','Stale decision')", [client]), /status_conflict/);
      await db.query("select recruitment_review($1,'active','Membership manually verified')", [client]);
      await as("service_role"); assert.equal((await db.query("select id from recruitment_email_outbox where member_id=$1 and kind='approved'", [client])).rows.length, 1);
    });
    await t.test("only approved members see their own prospects; rejecting membership revokes access without changing role", async () => {
      await as("postgres");
      lead = (await db.query<{ id: string }>("insert into recruitment_leads(member_id,submission_hash,full_name,phone,city,country,interest,language,consent_version,consent_text) values($1,'workflow-lead','Prospect Test','+212612345678','Rabat','MA','products','fr','test','consented') returning id", [client])).rows[0].id;
      await as("authenticated", client);
      assert.equal(await count("recruitment_leads"), 1);
      await db.query("update recruitment_leads set status='contacted' where id=$1", [lead]);
      assert.equal((await db.query<{ role: string }>("select role from profiles where id=$1", [client])).rows[0].role, "client");
      await as("postgres"); await db.query("update auth.users set email_confirmed_at=null where id=$1", [client]);
      await as("authenticated", client); assert.equal(await count("recruitment_leads"), 0);
      await as("postgres"); await db.query("update auth.users set email_confirmed_at=now() where id=$1", [client]);
      await as("authenticated", client); assert.equal(await count("recruitment_leads"), 1);
      await as("authenticated", other);
      assert.equal(await count("recruitment_leads"), 0);
      assert.equal((await db.query("update recruitment_leads set status='joined' where id=$1 returning id", [lead])).rows.length, 0);
      await as("authenticated", manager);
      await db.query("select review_membership_request($1,'active','rejected','Request rejected following review')", [client]);
      await as("authenticated", client);
      assert.equal(await count("recruitment_leads"), 0);
      assert.equal((await db.query<{ status: string }>("select status from recruitment_members")).rows[0].status, "rejected");
    });
    await t.test("unfinished portal entry points cannot bypass manual approval or membership numbers", async () => {
      await as("authenticated", owner);
      const settings = (await db.query<{ content: { portal: Record<string, unknown> }; updated_at: string }>("select content,updated_at from recruitment_settings")).rows[0];
      await assert.rejects(db.query("select save_portal_configuration($1,$2)", [settings.updated_at, { ...settings.content.portal, manual_approval: false }]), /manual_approval_required/);
      await as("service_role");
      const portalId = (await db.query<{ id: string }>("select submit_portal_application(repeat('c',64),repeat('d',64),repeat('e',64),$1) as id", [{ ...application, email: `${other}@example.invalid`, username: "portal_other", country: "MA", message: "Portal test", consent: true, membership_number: "MEMBER-005" }])).rows[0].id;
      await as("authenticated", other);
      await assert.rejects(db.query("select claim_portal_application(repeat('d',64))"), /approval_required/);
      await as("authenticated", reviewer);
      await assert.rejects(db.query("select review_portal_application($1,'pending','approved','','Manually verified')", [portalId]), /access_denied/);
      await as("authenticated", owner);
      await db.query("select review_portal_application($1,'pending','approved','','Manually verified')", [portalId]);
      await as("authenticated", other);
      await db.query("select claim_portal_application(repeat('d',64))");
      assert.equal((await db.query<{ role: string }>("select role from profiles where id=$1", [other])).rows[0].role, "client");
      assert.equal((await db.query<{ membership_number: string }>("select membership_number from recruitment_members")).rows[0].membership_number, "MEMBER-005");
    });
    await t.test("unverified accounts cannot be activated; revocation and final-owner protection still hold", async () => {
      await as("authenticated", unverified);
      await db.query("select recruitment_apply($1)", [{ ...application, username: "unverified_member", membership_number: "" }]);
      await as("authenticated", manager);
      await assert.rejects(db.query("select recruitment_review($1,'active','Manually reviewed')", [unverified]), /access_denied/);
      await as("authenticated", owner);
      await assert.rejects(db.query("select review_membership_request($1,'pending','active','Manually reviewed','MEMBER-008')", [unverified]), /verified_membership_required/);
      await as("authenticated", owner);
      await db.query("select set_account_permissions($1,array['members.read','members.update'],array['members.read'])", [manager]);
      await as("authenticated", manager);
      await assert.rejects(db.query("select recruitment_review($1,'pending','Attempt after revocation')", [client]), /access_denied/);
      await as("authenticated", owner);
      await assert.rejects(db.query("update profiles set role='client' where id=$1", [owner]), /last_super_admin/);
      await as("authenticated", broad);
      assert.equal((await db.query<{ allowed: boolean }>("select is_admin() as allowed")).rows[0].allowed, true);
      await as("postgres");
      await db.exec(readFileSync("database/migrations/20261023_workflow_separation.sql", "utf8"));
      await db.exec(readFileSync("database/migrations/20261024_membership_intake_manual_approval.sql", "utf8"));
      await db.exec(readFileSync("database/migrations/20261024_membership_number_on_approval.sql", "utf8"));
      assert.equal(await count("recruitment_applications"), 1);
      assert.equal((await db.query<{ status: string }>("select status from recruitment_members where user_id=$1", [client])).rows[0].status, "rejected");
    });
  } finally { await db.close(); }
});
