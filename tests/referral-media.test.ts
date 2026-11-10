import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import {
  memberPromotionCreateSchema,
  memberPromotionUpdateSchema,
  promotionVideoEmbedUrl,
} from "../src/lib/recruitment/domain.ts";

const migration = readFileSync(
  "database/migrations/20261030_member_referral_media.sql",
  "utf8",
);
const presentationMigration = readFileSync(
  "database/migrations/20261031_member_presentation_selection.sql",
  "utf8",
);
const memberA = "d005c4e6-fef7-42d7-92a5-02f56e4572d5";
const memberB = "68de1054-9c86-4ab7-a0a7-2482a5c63731";
const mediaA = "3d555324-f9fd-4392-946d-df815396a0db";
const mediaB = "4d555324-f9fd-4392-946d-df815396a0db";
const videoA = "5d555324-f9fd-4392-946d-df815396a0db";
const videoB = "6d555324-f9fd-4392-946d-df815396a0db";
const videoC = "7d555324-f9fd-4392-946d-df815396a0db";
const vimeoVideo = "8d555324-f9fd-4392-946d-df815396a0db";
const fileA = `${memberA}/7912703f-0215-4ceb-a5e0-364cc91b472a.jpg`;
const fileB = `${memberB}/8912703f-0215-4ceb-a5e0-364cc91b472a.jpg`;

test("member promotion media validates safe embeds and rejects privilege fields", () => {
  assert.equal(
    promotionVideoEmbedUrl("https://youtu.be/dQw4w9WgXcQ"),
    "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
  );
  assert.equal(
    promotionVideoEmbedUrl("https://vimeo.com/123456789"),
    "https://player.vimeo.com/video/123456789",
  );
  for (const url of [
    "http://youtube.com/watch?v=dQw4w9WgXcQ",
    "https://youtube.com.evil.invalid/watch?v=dQw4w9WgXcQ",
    "javascript:alert(1)",
  ]) {
    assert.equal(promotionVideoEmbedUrl(url), null, url);
  }
  assert.equal(
    memberPromotionCreateSchema.safeParse({
      media_kind: "video",
      external_url: "https://youtu.be/dQw4w9WgXcQ",
      caption: "Member video",
    }).success,
    true,
  );
  assert.equal(
    memberPromotionCreateSchema.safeParse({
      media_kind: "image",
      storage_path: `${memberA}/file.jpg`,
      member_id: memberB,
    }).success,
    false,
  );
  assert.equal(
    memberPromotionUpdateSchema.safeParse({
      id: mediaA,
      moderated_off: false,
    }).success,
    false,
  );
  assert.equal(
    memberPromotionUpdateSchema.safeParse({
      id: mediaA,
      is_presentation: true,
    }).success,
    true,
  );
});

test("private referral media storage and rows are isolated by active member RLS", async (t) => {
  const db = new PGlite({ extensions: { pgcrypto } });
  async function as(role: string, id = "") {
    await db.exec(`reset role; set role ${role}`);
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id]);
  }

  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create role service_role bypassrls;
      create schema auth;
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
      $$;
      grant usage on schema auth to anon, authenticated, service_role;
      grant execute on function auth.uid() to anon, authenticated, service_role;
      create schema storage;
      create table storage.buckets(
        id text primary key, name text, public boolean,
        file_size_limit bigint, allowed_mime_types text[]
      );
      create table storage.objects(
        id uuid primary key default gen_random_uuid(), bucket_id text, name text
      );
      alter table storage.objects enable row level security;
      create function storage.foldername(value text) returns text[] language sql immutable as $$
        select (string_to_array(value, '/'))[1:array_length(string_to_array(value, '/'), 1) - 1]
      $$;
      grant usage on schema storage to anon, authenticated, service_role;
      grant select, insert, update, delete on storage.objects to anon, authenticated, service_role;
      create table public.recruitment_members(user_id uuid primary key, status text not null);
      create function public.recruitment_active(member uuid) returns boolean
        language sql stable security definer set search_path = '' as $$
          select exists(select 1 from public.recruitment_members where user_id=member and status='active')
        $$;
      create function public.touch_updated_at() returns trigger language plpgsql as $$
        begin new.updated_at=now(); return new; end
      $$;
      insert into public.recruitment_members values
        ('${memberA}', 'active'), ('${memberB}', 'active');
    `);
    await db.exec(migration);
    await db.query(
      `insert into recruitment_member_media(id,member_id,media_kind,external_url,is_published,is_enabled)
       values($1,$2,'video','https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',true,true),
             ($3,$4,'video','https://www.youtube-nocookie.com/embed/9bZkp7q19f0',false,true)`,
      [videoA, memberA, videoB, memberB],
    );
    await db.exec(presentationMigration);

    await t.test("storage is private, bounded, and assigned to member folders", async () => {
      await as("postgres");
      const bucket = (await db.query<{ public: boolean; file_size_limit: number; allowed_mime_types: string[] }>(
        "select public,file_size_limit,allowed_mime_types from storage.buckets where id='recruitment-member-media'",
      )).rows[0];
      assert.equal(bucket.public, false);
      assert.equal(Number(bucket.file_size_limit), 25 * 1024 * 1024);
      assert.deepEqual(bucket.allowed_mime_types, ["image/jpeg", "image/png", "image/webp", "video/mp4", "video/webm"]);
    });

    await t.test("migration selects a member's eligible published video only", async () => {
      await as("postgres");
      const rows = (await db.query<{ id: string; is_presentation: boolean }>(
        "select id,is_presentation from recruitment_member_media where id in ($1,$2) order by id",
        [videoA, videoB],
      )).rows;
      assert.deepEqual(rows, [
        { id: videoA, is_presentation: true },
        { id: videoB, is_presentation: false },
      ]);
    });

    await t.test("members can change only their own eligible presentation video", async () => {
      await as("postgres");
      await db.query(
        `insert into recruitment_member_media(id,member_id,media_kind,external_url,is_published,is_enabled)
         values($1,$2,'video','https://www.youtube-nocookie.com/embed/L_jWHffIx5E',true,true),
               ($3,$2,'video','https://player.vimeo.com/video/123456789',true,true)`,
        [videoC, memberA, vimeoVideo],
      );
      await as("authenticated", memberA);
      await db.query("select public.recruitment_choose_presentation_media($1)", [videoC]);
      let rows = (await db.query<{ id: string; is_presentation: boolean }>(
        "select id,is_presentation from recruitment_member_media where member_id=$1 and media_kind='video' order by id",
        [memberA],
      )).rows;
      assert.deepEqual(rows, [
        { id: videoA, is_presentation: false },
        { id: videoC, is_presentation: true },
        { id: vimeoVideo, is_presentation: false },
      ]);

      await assert.rejects(
        db.query("select public.recruitment_choose_presentation_media($1)", [videoB]),
        /Video is not eligible for presentation/i,
      );
      await assert.rejects(
        db.query("select public.recruitment_choose_presentation_media($1)", [vimeoVideo]),
        /Video is not eligible for presentation/i,
      );
      rows = (await db.query<{ id: string; is_presentation: boolean }>(
        "select id,is_presentation from recruitment_member_media where member_id=$1 and media_kind='video' order by id",
        [memberA],
      )).rows;
      assert.equal(rows.filter((row) => row.is_presentation).length, 1);
      assert.equal(rows.find((row) => row.is_presentation)?.id, videoC);
    });

    await t.test("a member can only read, upload, update, or delete their own media", async () => {
      await as("postgres");
      await db.query(
        "insert into recruitment_member_media(id,member_id,media_kind,storage_path) values($1,$2,'image',$3),($4,$5,'image',$6)",
        [mediaA, memberA, fileA, mediaB, memberB, fileB],
      );

      await as("authenticated", memberA);
      assert.deepEqual(
        (await db.query<{ id: string }>("select id from recruitment_member_media where media_kind='image' order by id")).rows.map((row) => row.id),
        [mediaA],
      );
      await assert.rejects(
        db.query("insert into recruitment_member_media(member_id,media_kind,storage_path) values($1,'image',$2)", [memberB, fileB]),
        /row-level security|policy/i,
      );
      await assert.rejects(
        db.query("update recruitment_member_media set moderated_off=true where id=$1", [mediaA]),
        /permission denied/i,
      );
      assert.equal((await db.query("delete from recruitment_member_media where id=$1", [mediaB])).rows.length, 0);
      await db.query("insert into storage.objects(bucket_id,name) values('recruitment-member-media',$1)", [fileA]);
      await assert.rejects(
        db.query("insert into storage.objects(bucket_id,name) values('recruitment-member-media',$1)", [fileB]),
        /row-level security|policy/i,
      );
      assert.equal((await db.query<{ name: string }>("select name from storage.objects")).rows[0].name, fileA);
    });

    await t.test("anonymous visitors cannot query private media and inactive members lose access", async () => {
      await as("anon");
      await assert.rejects(db.query("select * from recruitment_member_media"), /permission denied/i);
      assert.equal((await db.query("select * from storage.objects")).rows.length, 0);

      await as("postgres");
      await db.query("update public.recruitment_members set status='pending' where user_id=$1", [memberA]);
      await as("authenticated", memberA);
      assert.equal((await db.query("select * from recruitment_member_media")).rows.length, 0);
      await assert.rejects(
        db.query("insert into storage.objects(bucket_id,name) values('recruitment-member-media',$1)", [fileA]),
        /row-level security|policy/i,
      );
    });

    await t.test("privileged moderation remains available to the server role", async () => {
      await as("service_role");
      assert.equal((await db.query("select id from recruitment_member_media order by id")).rows.length, 6);
      await db.query("update recruitment_member_media set moderated_off=true where id=$1", [mediaA]);
      assert.equal((await db.query<{ moderated_off: boolean }>("select moderated_off from recruitment_member_media where id=$1", [mediaA])).rows[0].moderated_off, true);
    });
  } finally {
    await db.close();
  }
});
