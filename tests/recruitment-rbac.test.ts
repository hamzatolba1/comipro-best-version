import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { isPlatformAdmin, isRecruitmentStaff, canUpdateRecruitment } from "../src/lib/auth/roles.ts";

test("role capabilities keep recruitment managers outside general administration", () => {
  assert.equal(isPlatformAdmin("super_admin"), true);
  assert.equal(isPlatformAdmin("recruitment_manager"), false);
  assert.equal(isRecruitmentStaff("recruitment_manager"), true);
  assert.equal(canUpdateRecruitment("recruitment_manager", false), false);
  assert.equal(canUpdateRecruitment("recruitment_manager", true), true);
  assert.equal(canUpdateRecruitment("client", true), false);
});

test("production RBAC migrations preserve applications and isolate all four roles", async (t) => {
  const db = new PGlite({ extensions: { pgcrypto } });
  const owner = "d005c4e6-fef7-42d7-92a5-02f56e4572d5";
  const admin = "68de1054-9c86-4ab7-a0a7-2482a5c63731";
  const manager = "45292f3c-fe02-44d1-a9fb-c4050ecafff6";
  const client = "bc772681-30d7-4dc6-a53d-f16957c7792e";
  let application: string;
  async function as(role: string, id = "") {
    await db.exec(`reset role;set role ${role}`);
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]);
  }
  async function grant(role: string, write = false, expected = "client", expectedWrite = false) {
    await as("authenticated", owner);
    return db.query("select public.change_account_access($1,$2,false,$3,$4,false,$5)", [manager, expected, expectedWrite, role, write]);
  }
  try {
    await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
      create schema auth;create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb,email_confirmed_at timestamptz);
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      grant usage on schema auth to anon,authenticated,service_role;grant execute on function auth.uid() to anon,authenticated,service_role;
      create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
      create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);alter table storage.objects enable row level security;
      grant usage on schema storage to anon,authenticated,service_role;grant select,insert,delete on storage.objects to anon,authenticated,service_role;`);
    for (const file of ["supabase_schema.sql", "database/migrations/20260722_platform_hardening.sql", "database/migrations/20261013_recruitment.sql", "database/migrations/20261014_comipro_security_and_recruitment_media.sql", "database/migrations/20261015_public_recruitment_applications.sql", "database/migrations/20261018_order_integrity.sql", "database/migrations/20261018_realtime_operations.sql", "database/migrations/20261018_recruitment_module_access.sql", "database/migrations/20261018_release_alignment.sql"])
      await db.exec(readFileSync(file, "utf8"));
    for (const [id, email] of [[owner, "ettolbahamza2@gmail.com"], [admin, "admin@example.invalid"], [manager, "manager@example.invalid"], [client, "client@example.invalid"]])
      await db.query("insert into auth.users values($1,$2,'{\"role\":\"super_admin\"}',now())", [id, email]);
    await db.query("update profiles set role='admin' where id=any($1::uuid[])", [[owner, admin]]);
    // Persist a candidate before upgrading: the migration must retain the original record.
    await as("service_role");
    application = (await db.query<{ id: string }>("select public.submit_recruitment_application(repeat('a',64),repeat('b',64),$1) as id", [{ full_name: "Prior Candidate", phone: "+12025550123", email: "candidate@example.invalid", city: "Rabat", category: "digital", consent: true, consent_version: "test", consent_text: "Integration consent" }])).rows[0].id;
    await as("postgres");
    await db.exec("grant select,insert,update,delete on public.profiles,public.orders,public.messages,public.notifications,public.support_tickets,public.email_logs,public.admin_activity_logs to authenticated;grant select,update,insert on public.profiles to service_role");
    for (let pass = 0; pass < 2; pass++) {
      await db.exec(readFileSync("database/migrations/20261019_recruitment_rbac.sql", "utf8"));
      await db.exec(readFileSync("database/migrations/20261019_public_form_operations.sql", "utf8"));
      await db.exec(readFileSync("database/migrations/20261019_owner_bootstrap.sql", "utf8"));
    }
    await t.test("upgrade preserves existing candidate and bootstraps only the verified owner", async () => {
      await as("postgres");
      assert.equal((await db.query("select * from recruitment_applications where id=$1", [application])).rows.length, 1);
      assert.equal((await db.query<{ role: string }>("select role from profiles where id=$1", [owner])).rows[0].role, "super_admin");
      assert.equal((await db.query<{ role: string }>("select role from profiles where id=$1", [client])).rows[0].role, "client");
    });
    await t.test("last active owner cannot be demoted, blocked or cascade-deleted", async () => {
      await as("authenticated", owner);
      await assert.rejects(db.query("select change_account_access($1,'super_admin',false,false,'client',false,false)", [owner]), /last_super_admin/);
      await assert.rejects(db.query("update profiles set blocked=true where id=$1", [owner]), /last_super_admin/);
      await as("postgres");
      await assert.rejects(db.query("delete from auth.users where id=$1", [owner]), /last_super_admin/);
    });
    await t.test("clients and service-role profile writes cannot assign privileged roles", async () => {
      await as("authenticated", client);
      await assert.rejects(db.query("update profiles set role='recruitment_manager' where id=$1", [client]), /Only admins/);
      await assert.rejects(db.query("update profiles set recruitment_can_update=true where id=$1", [client]), /Only admins/);
      await as("service_role");
      await assert.rejects(db.query("update profiles set role='super_admin' where id=$1", [client]), /Only admins/);
    });
    await t.test("only owner assigns manager; role changes create an audit record", async () => {
      await as("authenticated", admin);
      await assert.rejects(db.query("select change_account_access($1,'client',false,false,'recruitment_manager',false,false)", [manager]), /access_denied/);
      await grant("recruitment_manager");
      await as("postgres");
      assert.equal((await db.query("select * from admin_activity_logs where entity_id=$1 and action='user.access_update'", [manager])).rows.length, 1);
    });
    await t.test("read-only manager sees applications and history without general admin records", async () => {
      await as("postgres");
      await db.query("insert into recruitment_members(user_id,full_name,username,city,phone,email,membership_number,status) values($1,'Member','member_one','Rabat','+12025550123','member@example.invalid','MEM-001','active')", [manager]);
      await db.query("insert into recruitment_leads(member_id,submission_hash,full_name,phone,city,country,interest,language,consent_version,consent_text) values($1,'test-lead','Contact','+12025550123','Rabat','Morocco','both','fr','test','Test consent')", [manager]);
      await db.query("insert into orders(user_id,status,service_title) values($1,'submitted','Private order')", [client]);
      await as("authenticated", manager);
      assert.equal((await db.query<{ ok: boolean }>("select is_admin() as ok")).rows[0].ok, false);
      assert.equal((await db.query("select * from recruitment_applications")).rows.length, 1);
      assert.equal((await db.query("select * from recruitment_application_history")).rows.length, 1);
      assert.equal((await db.query("select * from recruitment_leads")).rows.length, 1);
      for (const table of ["orders", "messages", "notifications", "email_logs", "support_tickets", "admin_activity_logs"])
        assert.equal((await db.query(`select * from ${table}`)).rows.length, 0, table);
      assert.equal((await db.query("select * from profiles")).rows.length, 1);
      await assert.rejects(db.query("select update_recruitment_application($1,'new','reviewing','Denied')", [application]), /unauthorized/);
      await assert.rejects(db.query("select * from admin_order_status_counts()"), /admin_required/);
      // An existing referral membership must not bypass read-only staff permission.
      assert.equal((await db.query("update recruitment_leads set status='contacted' returning id")).rows.length, 0);
    });
    await t.test("explicit write grant permits only recruitment status/notes and records history", async () => {
      await grant("recruitment_manager", true, "recruitment_manager");
      await as("authenticated", manager);
      await db.query("select update_recruitment_application($1,'new','reviewing','Reviewed')", [application]);
      assert.equal((await db.query("select * from recruitment_application_history where application_id=$1", [application])).rows.length, 2);
      assert.equal((await db.query("update recruitment_leads set status='contacted' returning id")).rows.length, 1);
      await assert.rejects(db.query("update profiles set role='admin' where id=$1", [manager]), /Only admins/);
      await assert.rejects(db.query("select change_account_access($1,'client',false,false,'admin',false,false)", [client]), /access_denied/);
      await assert.rejects(db.query("select transition_order(gen_random_uuid(),'submitted','under_review','',true)"), /admin_required/);
      assert.equal((await db.query("update recruitment_settings set content='{}' where id=true returning id")).rows.length, 0);
    });
    await t.test("revocation takes effect without a new token; stale permission changes fail", async () => {
      await grant("client", false, "recruitment_manager", true);
      await as("authenticated", manager);
      assert.equal((await db.query("select * from recruitment_applications")).rows.length, 0);
      await assert.rejects(db.query("select update_recruitment_application($1,'reviewing','accepted','Denied')", [application]), /unauthorized/);
      await as("authenticated", owner);
      await assert.rejects(db.query("select change_account_access($1,'recruitment_manager',false,true,'admin',false,false)", [manager]), /access_conflict/);
    });
    await t.test("anonymous visitors never read candidate details; retries never duplicate notices", async () => {
      await as("service_role");
      const payload = { full_name: "New Candidate", phone: "+12025550123", city: "Rabat", category: "field", consent: true, consent_version: "test", consent_text: "Test consent" };
      const first = await db.query<{ id: string }>("select submit_recruitment_application(repeat('c',64),repeat('d',64),$1) as id", [payload]);
      const second = await db.query<{ id: string }>("select submit_recruitment_application(repeat('c',64),repeat('d',64),$1) as id", [payload]);
      assert.equal(first.rows[0].id, second.rows[0].id);
      await as("postgres");
      assert.equal((await db.query("select * from notifications where type='recruitment_application'")).rows.length, 1);
      await as("anon");
      await assert.rejects(db.query("select * from recruitment_applications"), /permission denied/);
    });
    await t.test("contact submissions retain all fields, deduplicate retries and remain admin-only", async () => {
      const payload = { name: "Contact Check", email: "contact@example.invalid", phone: "+12025550123", country: "Morocco", inquiry_type: "partnership", subject: "Contact integration check", message: "A meaningful contact message", consent: true, request_key: "21b812ef-573e-4ec8-af83-83582a06ddcc" };
      await as("service_role");
      const first = (await db.query<{ id: string }>("select submit_contact($1,null) as id", [payload])).rows[0].id;
      assert.equal((await db.query<{ id: string }>("select submit_contact($1,null) as id", [payload])).rows[0].id, first);
      await assert.rejects(db.query("select submit_contact($1,null)", [{ ...payload, message: "Changed content with the same key" }]), /submission_conflict/);
      await as("authenticated", client);
      assert.equal((await db.query("select * from contact_submissions")).rows.length, 0);
      await assert.rejects(db.query("select review_contact_submission($1,'new','reviewing')", [first]), /admin_required/);
      await as("authenticated", owner);
      const row = (await db.query<{ phone: string; country: string; inquiry_type: string }>("select * from contact_submissions where id=$1", [first])).rows[0];
      assert.equal(row.phone, payload.phone); assert.equal(row.country, "Morocco"); assert.equal(row.inquiry_type, "partnership");
      await db.query("select review_contact_submission($1,'new','reviewing')", [first]);
      await assert.rejects(db.query("select review_contact_submission($1,'new','closed')", [first]), /status_conflict/);
      assert.equal((await db.query("select * from notifications where type='contact_submission'")).rows.length, 1);
    });
    await t.test("admin order statistics include rows beyond the REST result limit", async () => {
      await as("postgres");
      await db.query("insert into orders(user_id,status,service_title) select $1,'submitted','Analytics coverage' from generate_series(1,1001)", [client]);
      await as("authenticated", owner);
      const counts = await db.query<{ status: string; total: number }>("select * from admin_order_status_counts()");
      assert.equal(Number(counts.rows.find((row) => row.status === "submitted")?.total), 1002);
      await as("authenticated", client);
      await assert.rejects(db.query("select * from admin_order_status_counts()"), /admin_required/);
    });
    await t.test("Auth account cleanup cascades normally while the final owner remains protected", async () => {
      await as("postgres");
      await db.exec("create role supabase_auth_admin;grant usage on schema auth to supabase_auth_admin;grant select,delete on auth.users to supabase_auth_admin");
      const disposable = "0fbf81a0-6c21-4c11-bfb7-d8c0f6905794";
      await db.query("insert into auth.users values($1,'disposable@example.invalid','{}',now())", [disposable]);
      await as("supabase_auth_admin");
      await db.query("delete from auth.users where id=$1", [disposable]);
      await assert.rejects(db.query("delete from auth.users where id=$1", [owner]), /last_super_admin/);
    });
  } finally { await db.close(); }
});
