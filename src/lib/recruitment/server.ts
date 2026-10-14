import "server-only";
import { cache } from "react";
import { createHash, randomBytes } from "node:crypto";
import { createPrivilegedClient } from "@/lib/supabase/admin";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserWithProfile } from "@/lib/auth/server";
import { assertSameOrigin } from "@/lib/security/request-guards";
import { getClientIp, rateLimit } from "@/lib/security/rate-limit";
import { defaultSettings } from "./content";
import type { Member, RecruitmentSettings } from "./domain";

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
export const loadSettings = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recruitment_settings")
    .select("content")
    .eq("id", true)
    .single();
  const settings = {
    ...defaultSettings,
    ...(data?.content ?? {}),
    options: { ...defaultSettings.options, ...(data?.content?.options ?? {}) },
  } as RecruitmentSettings;
  return { settings, configured: !error, supabase };
});
export async function recruitmentSession(admin = false) {
  const session = await getCurrentUserWithProfile();
  if (!session.user)
    return { ...session, member: null, error: "credentials", status: 401 };
  if (session.profile?.blocked || (admin && session.profile?.role !== "admin"))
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
  if (Number(request.headers.get("content-length") ?? 0) > 32_768)
    throw new Error("invalid");
  const body = await request.text();
  if (body.length > 32_768) throw new Error("invalid");
  return JSON.parse(body);
}
export const apiError = (error: string, status = 400) =>
  Response.json({ error }, { status });
