import "server-only";
import { readJsonBody } from "@/lib/security/json-body";
import { cache } from "react";
import { createHash, randomBytes } from "node:crypto";
import { createPrivilegedClient } from "@/lib/supabase/admin";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserWithProfile } from "@/lib/auth/server";
import { assertSameOrigin } from "@/lib/security/request-guards";
import { getClientIp, rateLimit } from "@/lib/security/rate-limit";
import { defaultSettings } from "./content";
import type {
  Member,
  PublicMemberPromotion,
  RecruitmentSettings,
} from "./domain";
import { isRecruitmentStaff } from "@/lib/auth/roles";

export const referralCookie = "recruitment-journey";
export const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");
export async function journeyToken() {
  const value = (await cookies()).get(referralCookie)?.value;
  return value && /^[a-f0-9]{64}$/.test(value) ? hashToken(value) : null;
}
export function newJourneyToken() {
  return randomBytes(32).toString("hex");
}
export function recruitmentPublicDatabase() {
  return createPrivilegedClient();
}
export async function loadPublicMemberPromotions(
  referralSlug: string,
): Promise<PublicMemberPromotion[]> {
  if (!/^[a-f0-9]{36}$/i.test(referralSlug)) return [];
  try {
    const database = createPrivilegedClient();
    const [{ data: member }, { data: settings }] = await Promise.all([
      database
        .from("recruitment_members")
        .select("user_id")
        .eq("referral_slug", referralSlug)
        .eq("status", "active")
        .maybeSingle(),
      database
        .from("recruitment_settings")
        .select("content")
        .eq("id", true)
        .maybeSingle(),
    ]);
    if (!member || settings?.content?.published !== true) return [];

    const { data: active, error: activeError } = await database.rpc(
      "recruitment_active",
      { member: member.user_id },
    );
    if (activeError || active !== true) return [];

    const { data: rows, error } = await database
      .from("recruitment_member_media")
      .select("id,media_kind,storage_path,external_url,caption,is_presentation,sort_order")
      .eq("member_id", member.user_id)
      .eq("is_enabled", true)
      .eq("is_published", true)
      .eq("moderated_off", false)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true })
      .limit(12);
    if (error || !rows) return [];

    const promotions = await Promise.all(
      rows.map(async (row) => {
        if (row.external_url) {
          return {
            id: row.id,
            media_kind: row.media_kind,
            url: row.external_url,
            embed_url: row.external_url,
            caption: row.caption,
            is_presentation: row.is_presentation,
            sort_order: row.sort_order,
          } satisfies PublicMemberPromotion;
        }
        if (!row.storage_path) return null;
        const { data: signed, error: signError } = await database.storage
          .from("recruitment-member-media")
          .createSignedUrl(row.storage_path, 60 * 60 * 6);
        if (signError || !signed?.signedUrl) return null;
        return {
          id: row.id,
          media_kind: row.media_kind,
          url: signed.signedUrl,
          embed_url: null,
          caption: row.caption,
          is_presentation: row.is_presentation,
          sort_order: row.sort_order,
        } satisfies PublicMemberPromotion;
      }),
    );
    return promotions.filter(
      (item): item is PublicMemberPromotion => item !== null,
    );
  } catch {
    return [];
  }
}
export const loadSettings = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recruitment_settings")
    .select("content")
    .eq("id", true)
    .single();
    const referralContent = { ...(data?.content ?? {}) };
    delete referralContent.portal;
    delete referralContent.video_url;
    delete referralContent.presentation_videos;
  const settings = {
    ...defaultSettings,
    ...referralContent,
    options: { ...defaultSettings.options, ...(data?.content?.options ?? {}) },
  } as RecruitmentSettings;
  return { settings, configured: !error, supabase };
});
export async function recruitmentSession(admin = false) {
  const session = await getCurrentUserWithProfile();
  if (!session.user)
    return { ...session, member: null, error: "credentials", status: 401 };
  if (!session.profile) return { ...session, member: null, error: "failed", status: 503 };
  if (session.profile?.blocked || (admin && !isRecruitmentStaff(session.profile?.role)))
    return { ...session, member: null, error: "credentials", status: 403 };
  const { data: member } = await session.supabase
    .from("recruitment_members")
    .select("*")
    .eq("user_id", session.user.id)
    .maybeSingle<Member>();
  if (!admin && member?.status !== "active")
    return { ...session, member, error: "credentials", status: 403 };
  return { ...session, member, error: null, status: 200 };
}
export async function guardRecruitment(
  request: Request,
  area: string,
  limit = 15,
) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const result = await rateLimit({
    key: `recruitment:${area}:${getClientIp(request)}`,
    limit,
    windowMs: 60_000,
  });
  return result.allowed
    ? null
    : Response.json(
        { error: "limit" },
        { status: 429, headers: { "Retry-After": "60" } },
      );
}
export async function readJson(request: Request): Promise<unknown> {
  return readJsonBody(request);
}
export const apiError = (error: string, status = 400) =>
  Response.json({ error }, { status });
