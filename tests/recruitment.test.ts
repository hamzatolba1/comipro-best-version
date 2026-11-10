import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import {
  leadSchema,
  registrationSchema,
  youtubeId,
  csvCell,
} from "../src/lib/recruitment/domain.ts";

const validLead = {
  full_name: "Visitor One",
  phone: "+212612345678",
  city: "Casablanca",
  country: "Maroc",
  email: "",
  consent: true,
  language: "fr",
};
test("lead validation requires explicit consent, contact fields and exactly supported language", () => {
  assert.equal(leadSchema.safeParse(validLead).success, true);
  assert.equal(
    leadSchema.safeParse({ ...validLead, email: undefined }).success,
    true,
  );
  for (const key of ["full_name", "phone", "city", "country", "consent"]) {
    assert.equal(
      leadSchema.safeParse({ ...validLead, [key]: undefined }).success,
      false,
      key,
    );
  }
  assert.equal(
    leadSchema.safeParse({ ...validLead, consent: false }).success,
    false,
  );
  assert.equal(
    leadSchema.safeParse({ ...validLead, member_id: "forged" }).success,
    false,
  );
  assert.equal(
    leadSchema.safeParse({ ...validLead, email: "wrong" }).success,
    false,
  );
  assert.equal(
    leadSchema.safeParse({ ...validLead, phone: "0612345678" }).success,
    false,
  );
});
test("member validation normalizes unique identifiers and rejects unsafe input", () => {
  const member = {
    full_name: "Member One",
    username: "MEMBER_ONE",
    city: "Rabat",
    phone: "+212612345678",
    email: "One@example.com",
    membership_number: "member-001",
    password: "long-safe-password",
    language: "ar",
  };
  const normalized = registrationSchema.parse(member);
  assert.equal(normalized.username, "member_one");
  assert.equal(normalized.membership_number, "MEMBER-001");
  assert.equal(registrationSchema.parse({ ...member, membership_number: "" }).membership_number, "");
  assert.equal(registrationSchema.parse(Object.fromEntries(Object.entries(member).filter(([key]) => key !== "membership_number"))).membership_number, "");
  assert.equal(
    registrationSchema.safeParse({ ...member, password: "short" }).success,
    false,
  );
  assert.equal(
    registrationSchema.safeParse({ ...member, status: "active" }).success,
    false,
  );
});
test("YouTube parsing restricts hosts and CSV neutralizes formula injection", () => {
  assert.equal(
    youtubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ"),
    "dQw4w9WgXcQ",
  );
  assert.equal(youtubeId("https://youtu.be/dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(
    youtubeId("https://youtube.com.evil.test/watch?v=dQw4w9WgXcQ"),
    null,
  );
  assert.equal(youtubeId("javascript:alert(1)"), null);
  assert.equal(csvCell('=HYPERLINK("x")'), '"\'=HYPERLINK(""x"")"');
  assert.equal(csvCell(" +212612345678"), '"\' +212612345678"');
});

test("recruitment migration enforces workflow and isolation in PostgreSQL", async (t) => {
  const db = new PGlite({ extensions: { pgcrypto } });
  const admin = "10000000-0000-4000-8000-000000000001";
  const a = "20000000-0000-4000-8000-000000000001";
  const b = "20000000-0000-4000-8000-000000000002";
  const c = "20000000-0000-4000-8000-000000000003";
  const tokenA = "a".repeat(64),
    tokenB = "b".repeat(64),
    tokenC = "c".repeat(64);
  let slugA = "",
    slugB = "",
    leadA = "",
    leadB = "";
  async function as(role: string, user = "") {
    await db.exec(`reset role;set role ${role};`);
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
      user,
    ]);
  }
  async function scalar(sql: string, values: unknown[] = []) {
    const result = await db.query<Record<string, unknown>>(sql, values);
    return result.rows[0]?.value;
  }
  async function register(id: string, number: string, username: string) {
    await as("postgres");
    const application = {
      full_name: username,
      username,
      city: "Rabat",
      phone: "+212612345678",
      membership_number: number,
      language: "fr",
      status: "active",
      role: "admin",
    };
    await db.query(
      "insert into auth.users(id,email,raw_user_meta_data) values($1,$2,$3)",
      [
        id,
        `${username}@example.com`,
        JSON.stringify({ recruitment: application }),
      ],
    );
    await db.query("insert into public.profiles(id,role) values($1,'client')", [
      id,
    ]);
  }
  try {
    await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
      create schema auth;create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      grant usage on schema auth to anon,authenticated,service_role;grant execute on function auth.uid() to anon,authenticated,service_role;
      create table public.profiles(id uuid primary key references auth.users(id),role text not null default 'client',blocked boolean not null default false);
      create function public.is_admin(user_id uuid default auth.uid()) returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.profiles where id=user_id and role='admin' and not blocked) $$;
      insert into auth.users values('${admin}','admin@example.com','{}');insert into public.profiles values('${admin}','admin',false);`);
    await db.exec(
      readFileSync("database/migrations/20261013_recruitment.sql", "utf8"),
    );
    await register(a, "CMP-001", "member_one");
    await register(b, "CMP-002", "member_two");
    await register(c, "CMP-003", "member_three");
    await t.test(
      "applications stay pending regardless of browser metadata",
      async () => {
        assert.equal(
          await scalar(
            "select status as value from recruitment_members where user_id=$1",
            [a],
          ),
          "pending",
        );
        assert.equal(
          await scalar(
            "select count(*)::int as value from recruitment_email_outbox",
          ),
          3,
        );
      },
    );
    await t.test(
      "membership numbers and usernames are protected by unique constraints",
      async () => {
        await assert.rejects(
          register(
            "20000000-0000-4000-8000-000000000009",
            "CMP-001",
            "member_duplicate",
          ),
          /unique|duplicate/i,
        );
        await assert.rejects(
          register(
            "20000000-0000-4000-8000-000000000008",
            "CMP-008",
            "member_one",
          ),
          /unique|duplicate/i,
        );
      },
    );
    await t.test(
      "client cannot approve or change their own membership",
      async () => {
        await as("authenticated", a);
        await assert.rejects(
          db.query("select recruitment_review($1,'active','forged')", [a]),
          /admin_required/,
        );
        await assert.rejects(
          db.query(
            "update recruitment_members set status='active' where user_id=$1",
            [a],
          ),
          /permission denied/,
        );
      },
    );
    await t.test(
      "only admin can approve; referral identifiers are distinct and stable",
      async () => {
        await as("authenticated", admin);
        for (const id of [a, b])
          await db.query(
            "select recruitment_review($1,'active','Membership manually verified')",
            [id],
          );
        const rows = await db.query<{ user_id: string; referral_slug: string }>(
          "select user_id,referral_slug from recruitment_members",
        );
        slugA = rows.rows.find((r) => r.user_id === a)!.referral_slug;
        slugB = rows.rows.find((r) => r.user_id === b)!.referral_slug;
        assert.notEqual(slugA, slugB);
        assert.match(slugA, /^[a-f0-9]{36}$/);
        await db.query(
          "select recruitment_review($1,'suspended','Test suspension')",
          [a],
        );
        await db.query(
          "select recruitment_review($1,'active','Verified reactivation')",
          [a],
        );
        assert.equal(
          await scalar(
            "select referral_slug as value from recruitment_members where user_id=$1",
            [a],
          ),
          slugA,
        );
      },
    );
    await t.test(
      "public journeys cannot start before platform publication",
      async () => {
        await as("service_role");
        assert.equal(
          await scalar("select recruitment_begin($1,$2) as value", [
            slugA,
            tokenA,
          ]),
          false,
        );
      },
    );
    await t.test("shared content is admin-managed", async () => {
      await as("authenticated", admin);
      await db.query("update recruitment_settings set content=$1", [
        JSON.stringify({
          published: true,
          video_url: "https://youtu.be/dQw4w9WgXcQ",
          privacy_contact: "privacy@example.com",
          consent_version: "1",
          consent: {
            ar: "نص الموافقة على التواصل وحفظ البيانات",
            fr: "Consent for contact and storage of personal information",
          },
        }),
      ]);
      await as("authenticated", a);
      const denied = await db.query(
        "update recruitment_settings set content='{}' returning id",
      );
      assert.equal(denied.rows.length, 0);
      assert.equal(
        (
          (await scalar(
            "select content as value from recruitment_settings",
          )) as { published: boolean }
        ).published,
        true,
      );
    });
    await t.test(
      "valid active referral can start; pending member cannot",
      async () => {
        await as("service_role");
        assert.equal(
          await scalar("select recruitment_begin($1,$2) as value", [
            slugA,
            tokenA,
          ]),
          true,
        );
        assert.equal(
          await scalar("select recruitment_begin($1,$2) as value", [
            slugB,
            tokenB,
          ]),
          true,
        );
        assert.equal(
          await scalar("select recruitment_begin('invalid',$1) as value", [
            tokenC,
          ]),
          false,
        );
      },
    );
    await t.test(
      "interest must be valid and original choice cannot be overwritten",
      async () => {
        await as("service_role");
        await assert.rejects(
          db.query("select recruitment_choose($1,'invalid')", [tokenA]),
          /invalid_interest/,
        );
        assert.equal(
          await scalar("select recruitment_choose($1,'products') as value", [
            tokenA,
          ]),
          true,
        );
        assert.equal(
          await scalar("select recruitment_choose($1,'opportunity') as value", [
            tokenA,
          ]),
          false,
        );
        assert.equal(
          (
            (await scalar("select recruitment_journey_info($1) as value", [
              tokenA,
            ])) as { interest: string }
          ).interest,
          "products",
        );
      },
    );
    await t.test(
      "missing interest or contact consent cannot be submitted",
      async () => {
        await as("service_role");
        await assert.rejects(
          db.query("select recruitment_submit($1,$2)", [
            tokenB,
            JSON.stringify(validLead),
          ]),
          /interest_and_consent_required/,
        );
        await assert.rejects(
          db.query("select recruitment_submit($1,$2)", [
            tokenA,
            JSON.stringify({ ...validLead, consent: false }),
          ]),
          /interest_and_consent_required/,
        );
      },
    );
    await t.test(
      "lead attribution is server-side and retries are idempotent; email optional",
      async () => {
        await as("service_role");
        leadA = (await scalar("select recruitment_submit($1,$2) as value", [
          tokenA,
          JSON.stringify({ ...validLead, member_id: b }),
        ])) as string;
        assert.equal(
          await scalar("select recruitment_submit($1,$2) as value", [
            tokenA,
            JSON.stringify(validLead),
          ]),
          leadA,
        );
        await as("authenticated", admin);
        const rows = await db.query<{
          member_id: string;
          interest: string;
          email: null;
          consent_at: string;
          consent_version: string;
        }>("select * from recruitment_leads where id=$1", [leadA]);
        assert.equal(rows.rows[0].member_id, a);
        assert.equal(rows.rows[0].interest, "products");
        assert.equal(rows.rows[0].email, null);
        assert.ok(rows.rows[0].consent_at);
        assert.equal(rows.rows[0].consent_version, "1");
      },
    );
    await t.test(
      "duplicate phone leads are retained and flagged; lead creation sends no emails",
      async () => {
        await as("postgres");
        const before = await scalar(
          "select count(*)::int as value from recruitment_email_outbox",
        );
        await as("service_role");
        await db.query("select recruitment_choose($1,'both')", [tokenB]);
        leadB = (await scalar("select recruitment_submit($1,$2) as value", [
          tokenB,
          JSON.stringify({ ...validLead, full_name: "Visitor Two" }),
        ])) as string;
        await as("authenticated", admin);
        assert.equal(
          await scalar("select count(*)::int as value from recruitment_leads"),
          2,
        );
        assert.equal(
          await scalar(
            "select duplicate_suspect as value from recruitment_leads where id=$1",
            [leadB],
          ),
          true,
        );
        assert.equal(
          await scalar(
            "select count(*)::int as value from recruitment_email_outbox",
          ),
          before,
        );
      },
    );
    await t.test(
      "members cannot read, update or export another member's leads",
      async () => {
        await as("authenticated", a);
        assert.equal(
          await scalar("select count(*)::int as value from recruitment_leads"),
          1,
        );
        assert.equal(
          await scalar(
            "select count(*)::int as value from recruitment_leads where id=$1",
            [leadB],
          ),
          0,
        );
        const result = await db.query(
          "update recruitment_leads set notes='forged' where id=$1 returning id",
          [leadB],
        );
        assert.equal(result.rows.length, 0);
        await assert.rejects(
          db.query("update recruitment_leads set member_id=$1 where id=$2", [
            b,
            leadA,
          ]),
          /permission denied/,
        );
        await db.query(
          "update recruitment_leads set status='contacted',notes='Follow-up scheduled' where id=$1",
          [leadA],
        );
        const summary = (await scalar(
          "select recruitment_summary('2000-01-01',now()) as value",
        )) as { total: number; contacted: number };
        assert.equal(summary.total, 1);
        assert.equal(summary.contacted, 1);
      },
    );
    await t.test(
      "anonymous visitors cannot read internal tables or bypass lead writes",
      async () => {
        await as("anon");
        for (const table of [
          "recruitment_leads",
          "recruitment_members",
          "recruitment_journeys",
          "recruitment_audit",
          "recruitment_email_outbox",
        ])
          await assert.rejects(
            db.exec(`select * from ${table}`),
            /permission denied/,
            table,
          );
        await assert.rejects(
          db.exec("select recruitment_claim_emails()"),
          /permission denied/,
        );
      },
    );
    await t.test(
      "pending/rejected/suspended and blocked members lose data access",
      async () => {
        await as("authenticated", c);
        assert.equal(
          await scalar("select count(*)::int as value from recruitment_leads"),
          0,
        );
        await as("authenticated", admin);
        for (const decision of ["rejected", "suspended"]) {
          await db.query(
            "select recruitment_review($1,$2,'Test access restriction')",
            [a, decision],
          );
          await as("authenticated", a);
          assert.equal(
            await scalar(
              "select count(*)::int as value from recruitment_leads",
            ),
            0,
          );
          await as("authenticated", admin);
        }
        await db.query(
          "select recruitment_review($1,'active','Verified again')",
          [a],
        );
        await as("postgres");
        await db.query("update profiles set blocked=true where id=$1", [a]);
        await as("authenticated", a);
        assert.equal(
          await scalar("select count(*)::int as value from recruitment_leads"),
          0,
        );
        await as("postgres");
        await db.query("update profiles set blocked=false where id=$1", [a]);
      },
    );
    await t.test(
      "expired referrals cannot submit or access attribution",
      async () => {
        await as("postgres");
        await db.query(
          "update recruitment_journeys set expires_at=now()-interval '1 minute' where token_hash=$1",
          [tokenB],
        );
        await as("service_role");
        assert.equal(
          await scalar("select recruitment_journey_info($1) as value", [
            tokenB,
          ]),
          null,
        );
        await assert.rejects(
          db.query("select recruitment_submit($1,$2)", [
            tokenB,
            JSON.stringify(validLead),
          ]),
          /referral_expired/,
        );
      },
    );
    await t.test(
      "administrator sees all records and can correct/erase with audit records",
      async () => {
        await as("authenticated", admin);
        assert.equal(
          await scalar("select count(*)::int as value from recruitment_leads"),
          2,
        );
        await db.query("select recruitment_correct($1,$2,false)", [
          leadA,
          JSON.stringify({ ...validLead, city: "Agadir" }),
        ]);
        assert.equal(
          await scalar(
            "select city as value from recruitment_leads where id=$1",
            [leadA],
          ),
          "Agadir",
        );
        await db.query("select recruitment_correct($1,'{}',true)", [leadA]);
        assert.equal(
          await scalar("select count(*)::int as value from recruitment_leads"),
          1,
        );
        assert.ok(
          Number(
            await scalar(
              "select count(*)::int as value from recruitment_audit where action='lead.erase'",
            ),
          ) > 0,
        );
      },
    );
    await t.test(
      "account email outbox is claimable only by service role and never by members",
      async () => {
        await as("authenticated", a);
        await assert.rejects(
          db.exec("select recruitment_claim_emails()"),
          /permission denied/,
        );
        await assert.rejects(
          db.query("select recruitment_begin($1,$2)", [slugA, tokenC]),
          /permission denied/,
        );
        await assert.rejects(
          db.query("select recruitment_submit($1,$2)", [
            tokenA,
            JSON.stringify(validLead),
          ]),
          /permission denied/,
        );
        await as("service_role");
        const jobs = await db.query<{ status: string }>(
          "select * from recruitment_claim_emails()",
        );
        assert.ok(jobs.rows.length >= 3);
        assert.ok(jobs.rows.every((row) => row.status === "processing"));
      },
    );
  } finally {
    await db.close();
  }
});
