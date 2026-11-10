import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserWithProfile } from "@/lib/auth/server";
import type { Permission } from "@/lib/auth/permissions";
import { closedPortal, portalConfigurationSchema } from "./domain";
import { JsonBodyError } from "@/lib/security/json-body";
import { ZodError } from "zod";

export const loadPortal = cache(async () => {
  const database = await createClient();
  const { data, error } = await database.from("recruitment_settings").select("content,updated_at").eq("id", true).single();
  const parsed = portalConfigurationSchema.safeParse(data?.content?.portal);
  return { config: parsed.success ? parsed.data : closedPortal, configured: !error && parsed.success, revision: data?.updated_at ?? "", database };
});
export async function requireCapability(permission: Permission) {
  const session = await getCurrentUserWithProfile();
  if (session.authUnavailable) return { ...session, error: "setup", status: 503 };
  if (!session.user) return { ...session, error: "credentials", status: 401 };
  if (!session.profile) return { ...session, error: "setup", status: 503 };
  if (session.profile.blocked) return { ...session, error: "credentials", status: 403 };
  const { data, error } = await session.supabase.rpc("has_permission", { requested: permission });
  return { ...session, error: error ? "setup" : data === true ? null : "credentials", status: error ? 503 : data === true ? 200 : 403 };
}
export function portalReply(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" } });
}
export function portalDatabaseError(error: { code?: string; message?: string }) {
  if (error.message?.includes("verified_membership_required")) return portalReply({ error: "verified_membership_required" }, 400);
  if (error.message?.includes("membership_number_required")) return portalReply({ error: "membership_number_required" }, 400);
  if (error.message?.includes("invalid_membership_number")) return portalReply({ error: "invalid" }, 400);
  if (error.message?.includes("portal_closed")) return portalReply({ error: "portal_closed" }, 403);
  if (error.code === "40001" || error.code === "23505") return portalReply({ error: "conflict" }, 409);
  if (error.code === "42501") return portalReply({ error: "credentials" }, 403);
  if (error.code === "P0002") return portalReply({ error: "not_found" }, 404);
  console.error("[comipro:portal]", { code: error.code ?? "unknown" });
  return portalReply({ error: "failed" }, 503);
}
export function portalRequestError(error: unknown) {
  if (error instanceof JsonBodyError) return portalReply({ error: "invalid" }, error.status);
  if (error instanceof ZodError) return portalReply({ error: "invalid" }, 400);
  return portalReply({ error: "failed" }, 503);
}
