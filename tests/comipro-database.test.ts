import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";

test("missing recruitment module installs without unrelated platform migrations", async () => {
  const db = new PGlite({ extensions: { pgcrypto } });
  try {
    await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
      create schema auth;create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      grant usage on schema auth to anon,authenticated,service_role;
      grant execute on function auth.uid() to anon,authenticated,service_role;`);
    for (const file of [
      "supabase_schema.sql",
      "database/migrations/20260722_platform_hardening.sql",
      "database/migrations/20261013_recruitment.sql",
      "database/migrations/20261018_recruitment_module_access.sql",
      "database/migrations/20261015_public_recruitment_applications.sql",
    ])
      await db.exec(readFileSync(file, "utf8"));
    await db.exec(
      readFileSync(
        "database/migrations/20261018_recruitment_module_access.sql",
        "utf8",
      ),
    );
    assert.ok(
      (
        await db.query<{ fn: string | null }>(
          "select to_regprocedure('public.account_enabled(uuid)') as fn",
        )
      ).rows[0].fn,
    );
    await db.exec("set role anon");
    assert.equal(
      (await db.query("select * from recruitment_settings where id=true")).rows
        .length,
      1,
    );
    await assert.rejects(
      db.query("select * from recruitment_members"),
      /permission denied/,
    );
    await assert.rejects(
      db.query("select * from recruitment_applications"),
      /permission denied/,
    );
    await db.exec("reset role;set role authenticated");
    assert.equal(
      (await db.query("select * from recruitment_settings where id=true")).rows
        .length,
      1,
    );
    assert.equal(
      (
        await db.query(
          "update recruitment_settings set content='{}' where id=true returning id",
        )
      ).rows.length,
      0,
    );
    assert.equal(
      (await db.query("select * from recruitment_applications")).rows.length,
      0,
    );
  } finally {
    await db.close();
  }
});

test("duplicate membership numbers do not block a pending membership request", async () => {
  const db = new PGlite({ extensions: { pgcrypto } });
  try {
    await db.exec(`
      create schema auth;
      create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb);
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
      $$;
      create table public.recruitment_members(
        user_id uuid primary key, full_name text, username text unique, city text,
        phone text, email text, membership_number text unique, language text, status text
      );
      create table public.recruitment_email_outbox(member_id uuid, kind text);
      create function public.portal_registration_enabled() returns boolean language sql as $$ select true $$;
      create function public.portal_accepts_applications() returns boolean language sql as $$ select true $$;
      create function public.account_enabled(uuid) returns boolean language sql as $$ select true $$;
    `);
    await db.exec(readFileSync("database/migrations/20261029_membership_duplicate_signup.sql", "utf8"));
    await db.exec(`create trigger membership_test_signup after insert on auth.users
      for each row execute function public.recruitment_register_from_auth()`);

    await db.query(
      `insert into auth.users values
        ('40000000-0000-4000-8000-000000000001','first@example.com',
          '{"recruitment":{"full_name":"First","username":"first_user","city":"City","phone":"+212600000001","membership_number":"123456"}}'),
        ('40000000-0000-4000-8000-000000000002','second@example.com',
          '{"recruitment":{"full_name":"Second","username":"second_user","city":"City","phone":"+212600000002","membership_number":"123456"}}')`,
    );
    const registrations = await db.query<{ membership_number: string | null; status: string }>(
      "select membership_number,status from public.recruitment_members order by username",
    );
    assert.deepEqual(registrations.rows, [
      { membership_number: "123456", status: "pending" },
      { membership_number: null, status: "pending" },
    ]);
    assert.equal((await db.query("select * from public.recruitment_email_outbox")).rows.length, 2);

    await db.exec("alter table auth.users disable trigger membership_test_signup");
    await db.query("insert into auth.users values($1,$2,'{}')", [
      "40000000-0000-4000-8000-000000000003",
      "third@example.com",
    ]);
    await db.query(
      "select set_config('request.jwt.claim.sub',$1,false)",
      ["40000000-0000-4000-8000-000000000003"],
    );
    await db.query(
      `select public.recruitment_apply($1::jsonb)`,
      [JSON.stringify({
        full_name: "Third",
        username: "third_user",
        city: "City",
        phone: "+212600000003",
        membership_number: "123456",
        language: "fr",
      })],
    );
    const selfApplied = await db.query<{ membership_number: string | null; status: string }>(
      "select membership_number,status from public.recruitment_members where user_id=$1",
      ["40000000-0000-4000-8000-000000000003"],
    );
    assert.deepEqual(selfApplied.rows, [{ membership_number: null, status: "pending" }]);
  } finally {
    await db.close();
  }
});

test("full Comipro schema and new migrations remain compatible", async (t) => {
  const db = new PGlite({ extensions: { pgcrypto } });
  const client = "30000000-0000-4000-8000-000000000001";
  const admin = "30000000-0000-4000-8000-000000000002";
  async function as(role: string, id = "") {
    await db.exec(`reset role;set role ${role}`);
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]);
  }
  try {
    await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
      create schema auth;create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      grant usage on schema auth to anon,authenticated,service_role;grant execute on function auth.uid() to anon,authenticated,service_role;
      create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
      create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);alter table storage.objects enable row level security;
      grant usage on schema storage to anon,authenticated,service_role;grant select,insert,delete on storage.objects to anon,authenticated,service_role;`);
    for (const file of [
      "supabase_schema.sql",
      "database/migrations/20260722_platform_hardening.sql",
    ])
      await db.exec(readFileSync(file, "utf8"));
    await db.query(
      "insert into auth.users values($1,'client@example.com','{}'),($2,'admin@example.com','{}')",
      [client, admin],
    );
    await db.exec(
      "grant select,insert,update on public.profiles,public.services,public.orders,public.order_events,public.messages,public.notifications,public.service_catalog,public.contact_submissions to authenticated;grant select on public.support_tickets,public.admin_activity_logs to authenticated;grant select on public.profiles,public.services,public.orders,public.order_events,public.messages,public.notifications,public.service_catalog to anon",
    );
    for (const file of [
      "database/migrations/20261013_recruitment.sql",
      "database/migrations/20261014_comipro_security_and_recruitment_media.sql",
      "database/migrations/20261015_public_recruitment_applications.sql",
      "database/migrations/20261018_order_integrity.sql",
      "database/migrations/20261018_realtime_operations.sql",
      "database/migrations/20261018_recruitment_module_access.sql",
      "database/migrations/20261018_release_alignment.sql",
    ])
      await db.exec(readFileSync(file, "utf8"));
    // Match production's partially installed state and verify repeatable upgrades.
    await db.exec("drop trigger prevent_client_role_changes on profiles;alter table services drop column image_url;alter table services drop column updated_at;");
    for (const file of [
      "database/migrations/20261014_comipro_security_and_recruitment_media.sql",
      "database/migrations/20261018_order_integrity.sql",
      "database/migrations/20261018_realtime_operations.sql",
      "database/migrations/20261018_release_alignment.sql",
    ]) await db.exec(readFileSync(file, "utf8"));
    // Bootstrap an initial administrator through the database owner, never public signup.
    await db.query("update profiles set role='admin' where id=$1", [admin]);
    await db.exec("grant select,update on public.profiles to service_role");
    await as("service_role");
    await assert.rejects(
      db.query("update profiles set role='admin' where id=$1", [client]),
      /Only admins/,
    );
    await t.test(
      "profile insertion cannot bootstrap an administrator",
      async () => {
        await as("postgres");
        await db.query("delete from profiles where id=$1", [client]);
        await as("authenticated", client);
        await assert.rejects(
          db.query("insert into profiles(id,role) values($1,'admin')", [
            client,
          ]),
          /row-level security/,
        );
        await db.query("insert into profiles(id,role) values($1,'client')", [
          client,
        ]);
        await assert.rejects(
          db.query("update profiles set role='admin' where id=$1", [client]),
          /Only admins/,
        );
      },
    );
    await t.test(
      "order insert atomically creates support message, timeline and both notifications",
      async () => {
        await as("authenticated", client);
        const order = await db.query<{ id: string }>(
          "insert into orders(user_id,service_slug,service_title,requirements,status) values($1,'website-development','Website development','Build my company website','submitted') returning id",
          [client],
        );
        assert.equal(
          (
            await db.query("select * from messages where order_id=$1", [
              order.rows[0].id,
            ])
          ).rows.length,
          1,
        );
        assert.equal(
          (
            await db.query("select * from order_events where order_id=$1", [
              order.rows[0].id,
            ])
          ).rows.length,
          1,
        );
        assert.equal(
          (await db.query("select * from notifications")).rows.length,
          1,
        );
        await as("authenticated", admin);
        assert.equal(
          (await db.query("select * from notifications")).rows.length,
          2,
        );
      },
    );
    await t.test(
      "initial order state and retry keys are protected at the database boundary",
      async () => {
        await as("authenticated", client);
        const longBrief = await db.query<{ id: string }>(
          "insert into orders(user_id,service_title,requirements,status) values($1,'Website development',$2,'submitted') returning id",
          [client, "a".repeat(5000)],
        );
        assert.equal((await db.query<{ size: number }>(
          "select length(body) as size from messages where order_id=$1", [longBrief.rows[0].id],
        )).rows[0].size, 5000);
        for (const status of ["completed", "payment_approved", "draft"]) {
          await assert.rejects(
            db.query("insert into orders(user_id,status) values($1,$2)", [
              client,
              status,
            ]),
            /invalid_initial_order_state/,
          );
        }
        await assert.rejects(
          db.query(
            "insert into orders(user_id,status,payment_status) values($1,'submitted','approved')",
            [client],
          ),
          /invalid_initial_order_state/,
        );
        await assert.rejects(
          db.query(
            "insert into orders(user_id,status,payment_proof_url) values($1,'submitted','javascript:alert(1)')",
            [client],
          ),
          /invalid_payment_proof_url/,
        );
        const key = "40000000-0000-4000-8000-000000000001";
        await db.query(
          "insert into orders(user_id,status,request_key) values($1,'submitted',$2)",
          [client, key],
        );
        await assert.rejects(
          db.query(
            "insert into orders(user_id,status,request_key) values($1,'submitted',$2)",
            [client, key],
          ),
          /unique constraint/,
        );
      },
    );
    await t.test(
      "order transitions enforce roles, legal states, concurrency and atomic history",
      async () => {
        await as("authenticated", client);
        const created = await db.query<{ id: string }>(
          "insert into orders(user_id,status,service_title) values($1,'submitted','Test project') returning id",
          [client],
        );
        const id = created.rows[0].id;
        await assert.rejects(
          db.query("select transition_order($1,'submitted','under_review')", [
            id,
          ]),
          /admin_required/,
        );
        await as("authenticated", admin);
        await assert.rejects(
          db.query("select transition_order($1,'submitted','completed')", [id]),
          /invalid_transition/,
        );
        await db.query(
          "select transition_order($1,'submitted','under_review','Review started',true)",
          [id],
        );
        await assert.rejects(
          db.query("select transition_order($1,'submitted','cancelled')", [id]),
          /status_conflict/,
        );
        await db.query(
          "select transition_order($1,'under_review','under_review')",
          [id],
        );
        assert.equal(
          (
            await db.query(
              "select * from order_events where order_id=$1 and event_type='status_changed'",
              [id],
            )
          ).rows.length,
          1,
        );
        assert.equal(
          (
            await db.query(
              "select * from notifications where type='order_status' and metadata->>'order_id'=$1",
              [id],
            )
          ).rows.length,
          1,
        );
        await as("postgres");
        await db.exec(
          "create function reject_test_notice() returns trigger language plpgsql as $$ begin if new.type='order_status' then raise exception 'simulated_notice_failure'; end if; return new; end $$;create trigger reject_test_notice before insert on notifications for each row execute function reject_test_notice();",
        );
        await as("authenticated", admin);
        await assert.rejects(
          db.query("select transition_order($1,'under_review','cancelled')", [
            id,
          ]),
          /simulated_notice_failure/,
        );
        assert.equal(
          (
            await db.query<{ status: string }>(
              "select status from orders where id=$1",
              [id],
            )
          ).rows[0].status,
          "under_review",
        );
        assert.equal(
          (
            await db.query(
              "select * from order_events where order_id=$1 and event_type='status_changed'",
              [id],
            )
          ).rows.length,
          1,
        );
        await as("postgres");
        await db.exec(
          "drop trigger reject_test_notice on notifications;drop function reject_test_notice();",
        );
      },
    );
    await t.test(
      "disabled catalog slugs remain unavailable to public fallbacks",
      async () => {
        await as("authenticated", admin);
        await db.exec(
          "insert into service_catalog(slug,title,service_type,category,description,enabled) values('website-development','Website development','online','Development','A professional website development service',false)",
        );
        await as("anon");
        const rows = await db.query<{ slugs: string[] }>(
          "select disabled_service_slugs() as slugs",
        );
        assert.ok(rows.rows[0].slugs.includes("website-development"));
        assert.equal(
          (
            await db.query(
              "select * from service_catalog where slug='website-development'",
            )
          ).rows.length,
          0,
        );
      },
    );
    await t.test(
      "contact form RPC persists submission and admin notice without granting anonymous table access",
      async () => {
        await as("anon");
        await assert.rejects(
          db.exec("select submit_contact('{}',null)"),
          /permission denied/,
        );
        await as("service_role");
        await db.query("select submit_contact($1,null)", [
          JSON.stringify({
            name: "Contact Visitor",
            email: "visitor@example.com",
            subject: "Project inquiry",
            message: "Please contact me about a website.",
            consent: true,
          }),
        ]);
        await as("authenticated", admin);
        assert.equal(
          (await db.query("select * from contact_submissions")).rows.length,
          1,
        );
        assert.equal(
          (
            await db.query(
              "select * from notifications where type='contact_submission'",
            )
          ).rows.length,
          1,
        );
      },
    );
    await t.test(
      "public recruitment media can only be uploaded by administrators",
      async () => {
        await as("authenticated", client);
        await assert.rejects(
          db.exec(
            "insert into storage.objects(bucket_id,name) values('recruitment-media','forged.png')",
          ),
          /row-level security/,
        );
        await as("authenticated", admin);
        await db.exec(
          "insert into storage.objects(bucket_id,name) values('recruitment-media','approved.png')",
        );
        await as("anon");
        assert.equal(
          (await db.query("select * from storage.objects")).rows.length,
          1,
        );
      },
    );
    await t.test(
      "membership email follows verified auth email changes",
      async () => {
        await as("authenticated", client);
        await db.query("select recruitment_apply($1)", [
          JSON.stringify({
            full_name: "Client Member",
            username: "client_member",
            city: "Rabat",
            phone: "+212612345678",
            membership_number: "CM-100",
            language: "fr",
          }),
        ]);
        await as("postgres");
        await db.query(
          "update auth.users set email='new-client@example.com' where id=$1",
          [client],
        );
        const result = await db.query<{ email: string }>(
          "select email from recruitment_members where user_id=$1",
          [client],
        );
        assert.equal(result.rows[0].email, "new-client@example.com");
      },
    );
    await t.test("saved service lists are isolated by owner", async () => {
      await as("authenticated", client);
      await db.query(
        "insert into saved_services(user_id,service_slug) values($1,'social-media-management')",
        [client],
      );
      await as("authenticated", admin);
      assert.equal(
        (await db.query("select * from saved_services")).rows.length,
        0,
      );
      await assert.rejects(
        db.query(
          "insert into saved_services(user_id,service_slug) values($1,'plumbing')",
          [client],
        ),
        /row-level security/,
      );
      await as("authenticated", client);
      assert.equal(
        (await db.query("select * from saved_services")).rows.length,
        1,
      );
    });
    await t.test(
      "clients cannot forge support replies; admins can reply with audit and notification",
      async () => {
        await as("authenticated", client);
        const created = await db.query<{ id: string }>(
          "insert into support_tickets(user_id,subject,description) values($1,'Website request','Please help with my website order') returning id",
          [client],
        );
        await assert.rejects(
          db.query("update support_tickets set reply='forged' where id=$1", [
            created.rows[0].id,
          ]),
          /permission denied/,
        );
        await assert.rejects(
          db.query("select respond_to_support($1,'forged','resolved')", [
            created.rows[0].id,
          ]),
          /admin_required/,
        );
        await as("authenticated", admin);
        await db.query(
          "select respond_to_support($1,'We are reviewing your request.','pending')",
          [created.rows[0].id],
        );
        await as("authenticated", client);
        const result = await db.query<{ reply: string; status: string }>(
          "select reply,status from support_tickets where id=$1",
          [created.rows[0].id],
        );
        assert.equal(result.rows[0].status, "pending");
        assert.equal(result.rows[0].reply, "We are reviewing your request.");
        assert.equal(
          (
            await db.query(
              "select * from notifications where type='support_reply'",
            )
          ).rows.length,
          1,
        );
      },
    );
    await t.test(
      "two customers and admin exchange persisted messages without cross-account access",
      async () => {
        const other = "30000000-0000-4000-8000-000000000003";
        await as("postgres");
        await db.query(
          "insert into auth.users values($1,'second@example.com','{}')",
          [other],
        );
        await as("authenticated", client);
        const order = (
          await db.query<{ id: string }>(
            "insert into orders(user_id,status,service_title) values($1,'submitted','Customer A project') returning id",
            [client],
          )
        ).rows[0].id;
        const key = "50000000-0000-4000-8000-000000000001";
        const sent = (
          await db.query<{ id: string }>(
            "select (send_order_message($1,'Hello support',$2)).id as id",
            [order, key],
          )
        ).rows[0].id;
        const retry = (
          await db.query<{ id: string }>(
            "select (send_order_message($1,'Hello support',$2)).id as id",
            [order, key],
          )
        ).rows[0].id;
        assert.equal(sent, retry);
        await assert.rejects(
          db.query("select send_order_message($1,'Different content',$2)", [
            order,
            key,
          ]),
          /message_conflict/,
        );
        await assert.rejects(
          db.query("select send_order_message($1,'   ',gen_random_uuid())", [
            order,
          ]),
          /invalid_message/,
        );
        await assert.rejects(
          db.query("select send_order_message($1,$2,gen_random_uuid())", [
            order,
            "x".repeat(5001),
          ]),
          /invalid_message/,
        );
        await assert.rejects(
          db.query(
            "insert into messages(order_id,sender_id,body) values($1,$2,'   ')",
            [order, client],
          ),
          /invalid_message/,
        );
        await as("authenticated", other);
        assert.equal(
          (await db.query("select * from orders where id=$1", [order])).rows
            .length,
          0,
        );
        assert.equal(
          (await db.query("select * from messages where order_id=$1", [order]))
            .rows.length,
          0,
        );
        assert.equal(
          (
            await db.query("select * from order_events where order_id=$1", [
              order,
            ])
          ).rows.length,
          0,
        );
        await assert.rejects(
          db.query(
            "select send_order_message($1,'Not my conversation',gen_random_uuid())",
            [order],
          ),
          /conversation_forbidden/,
        );
        await assert.rejects(
          db.query("select mark_order_messages_read($1,$2)", [order, sent]),
          /conversation_forbidden/,
        );
        assert.equal(
          (
            await db.query(
              "select * from order_unread_counts(array[$1]::uuid[])",
              [order],
            )
          ).rows.length,
          0,
        );
        await as("authenticated", admin);
        assert.equal(
          (await db.query("select * from messages where id=$1", [sent])).rows
            .length,
          1,
        );
        assert.equal(
          (
            await db.query(
              "select * from notifications where type='order_message' and metadata->>'message_id'=$1",
              [sent],
            )
          ).rows.length,
          1,
        );
        await db.query("select mark_order_messages_read($1,$2)", [order, sent]);
        assert.equal(
          (
            await db.query(
              "select * from order_unread_counts(array[$1]::uuid[])",
              [order],
            )
          ).rows.length,
          0,
        );
        const answer = (
          await db.query<{ id: string }>(
            "select (send_order_message($1,'We are reviewing your project',gen_random_uuid())).id as id",
            [order],
          )
        ).rows[0].id;
        await as("authenticated", client);
        assert.equal(
          (await db.query("select * from messages where id=$1", [answer])).rows
            .length,
          1,
        );
        assert.equal(
          Number(
            (
              await db.query<{ unread: number }>(
                "select * from order_unread_counts(array[$1]::uuid[])",
                [order],
              )
            ).rows[0].unread,
          ),
          1,
        );
        await db.query("select mark_order_messages_read($1,$2)", [
          order,
          answer,
        ]);
        assert.equal(
          (
            await db.query(
              "select * from order_unread_counts(array[$1]::uuid[])",
              [order],
            )
          ).rows.length,
          0,
        );
        const legacy = await db.query<{ id: string }>(
          "insert into messages(order_id,sender_id,body) values($1,$2,'Legacy client send') returning id",
          [order, client],
        );
        const marked = await db.query(
          "update messages set read=true where id=$1 returning id",
          [legacy.rows[0].id],
        );
        assert.equal(
          marked.rows.length,
          0,
          "senders cannot forge recipient read receipts",
        );
        await as("authenticated", other);
        assert.equal(
          (await db.query("select * from messages where id=$1", [answer])).rows
            .length,
          0,
        );
      },
    );
    await t.test(
      "blocked accounts cannot access operational records through direct database calls",
      async () => {
        await as("authenticated", admin);
        await db.query("update profiles set blocked=true where id=$1", [
          client,
        ]);
        await as("authenticated", client);
        for (const table of [
          "orders",
          "messages",
          "notifications",
          "support_tickets",
          "saved_services",
        ])
          assert.equal(
            (await db.query(`select * from ${table}`)).rows.length,
            0,
            table,
          );
        await assert.rejects(
          db.query(
            "insert into saved_services(user_id,service_slug) values($1,'plumbing')",
            [client],
          ),
          /row-level security/,
        );
      },
    );
    await t.test(
      "public applications persist idempotently and remain admin-only with audited status changes",
      async () => {
        const details = {
          full_name: "Candidate Test",
          phone: "+212612345678",
          email: "candidate@example.com",
          city: "Rabat",
          category: "digital",
          experience: "Three years",
          motivation: "Interested in collaborating",
          consent: true,
          consent_version: "test",
          consent_text: "Test consent",
        };
        const key = "a".repeat(64),
          hash = "b".repeat(64);
        await as("anon");
        await assert.rejects(
          db.query("select submit_recruitment_application($1,$2,$3)", [
            key,
            hash,
            details,
          ]),
          /permission denied/,
        );
        await assert.rejects(
          db.query("select * from recruitment_applications"),
          /permission denied/,
        );
        await as("service_role");
        const inserted = await db.query<{ id: string }>(
          "select submit_recruitment_application($1,$2,$3) as id",
          [key, hash, details],
        );
        const id = inserted.rows[0].id;
        const retry = await db.query<{ id: string }>(
          "select submit_recruitment_application($1,$2,$3) as id",
          [key, hash, details],
        );
        assert.equal(retry.rows[0].id, id);
        await assert.rejects(
          db.query("select submit_recruitment_application($1,$2,$3)", [
            key,
            "c".repeat(64),
            details,
          ]),
          /submission_conflict/,
        );
        await assert.rejects(
          db.query("select submit_recruitment_application($1,$2,$3)", [
            "d".repeat(64),
            hash,
            { ...details, consent: false },
          ]),
          /consent_required/,
        );
        await as("authenticated", client);
        assert.equal(
          (await db.query("select * from recruitment_applications")).rows
            .length,
          0,
        );
        await assert.rejects(
          db.query(
            "select update_recruitment_application($1,'new','accepted','forged')",
            [id],
          ),
          /unauthorized/,
        );
        await as("authenticated", admin);
        assert.equal(
          (await db.query("select * from recruitment_applications")).rows
            .length,
          1,
        );
        await db.query(
          "select update_recruitment_application($1,'new','reviewing','Contact candidate')",
          [id],
        );
        const result = await db.query<{ status: string; notes: string }>(
          "select status,notes from recruitment_applications where id=$1",
          [id],
        );
        assert.equal(result.rows[0].status, "reviewing");
        assert.equal(result.rows[0].notes, "Contact candidate");
        await assert.rejects(
          db.query(
            "select update_recruitment_application($1,'new','accepted','')",
            [id],
          ),
          /status_conflict/,
        );
        const history = await db.query<{
          actor_id: string;
          new_status: string;
        }>(
          "select actor_id,new_status from recruitment_application_history where application_id=$1 and actor_id is not null",
          [id],
        );
        assert.equal(history.rows[0].actor_id, admin);
        assert.equal(history.rows[0].new_status, "reviewing");
        await assert.rejects(
          db.query(
            "update recruitment_applications set status='accepted' where id=$1",
            [id],
          ),
          /permission denied/,
        );
      },
    );
  } finally {
    await db.close();
  }
});
