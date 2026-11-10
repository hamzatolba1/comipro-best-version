import "server-only";
import { getCurrentUserWithProfile } from "@/lib/auth/server";
import type { MembershipSnapshot } from "./membership";

export async function loadOwnMembership(): Promise<MembershipSnapshot> {
  const session = await getCurrentUserWithProfile();
  if (session.authUnavailable) return { authenticated: false, email: null, membership: null, error: "unavailable" };
  if (!session.user) return { authenticated: false, email: null, membership: null, error: null };
  const identity = { authenticated: true, email: session.user.email ?? null };
  if (!session.profile) return { ...identity, membership: null, error: "unavailable" };
  if (session.profile.blocked) return { ...identity, membership: null, error: "blocked" };
  const { data, error } = await session.supabase.from("recruitment_members")
    .select("user_id,status,created_at,approved_at").eq("user_id", session.user.id).maybeSingle();
  return { ...identity, membership: error ? null : data, error: error ? "unavailable" : null };
}
