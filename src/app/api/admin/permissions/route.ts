import { z } from "zod";
import { getCurrentUserWithProfile } from "@/lib/auth/server";
import { permissions } from "@/lib/auth/permissions";
import { guardRecruitment, readJson } from "@/lib/recruitment/server";
import { portalReply, portalDatabaseError, portalRequestError } from "@/lib/opportunities/server";

async function ownerSession() {
  const session = await getCurrentUserWithProfile();
  return { ...session, allowed: session.profile?.role === "super_admin" && !session.profile.blocked };
}
export async function GET(request: Request) {
  const session = await ownerSession();
  if (!session.allowed) return portalReply({ error: "credentials" }, session.user ? 403 : 401);
  const input = z.object({ target: z.uuid() }).strict().safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!input.success) return portalReply({ error: "invalid" }, 400);
  const { data, error } = await session.supabase.from("account_permissions").select("permission").eq("user_id", input.data.target).order("permission");
  return error ? portalReply({ error: "failed" }, 503) : portalReply({ permissions: data.map((item) => item.permission) });
}
export async function PATCH(request: Request) {
  const denied = await guardRecruitment(request, "account-permissions", 15);
  if (denied) return denied;
  const session = await ownerSession();
  if (!session.allowed) return portalReply({ error: "credentials" }, session.user ? 403 : 401);
  try {
    const input = z.object({ target: z.uuid(), expected: z.array(z.enum(permissions)).max(permissions.length), desired: z.array(z.enum(permissions)).max(permissions.length) }).strict().parse(await readJson(request));
    const { error } = await session.supabase.rpc("set_account_permissions", input);
    return error ? portalDatabaseError(error) : portalReply({ ok: true });
  } catch (error) { return portalRequestError(error); }
}
