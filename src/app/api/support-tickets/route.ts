import { getCurrentUserWithProfile } from "@/lib/auth/server";
import { isPlatformAdmin } from "@/lib/auth/roles";
import { assertSameOrigin } from "@/lib/security/request-guards";
import { getClientIp, rateLimit } from "@/lib/security/rate-limit";
import { z } from "zod";
export async function GET(request: Request) {
  const session = await getCurrentUserWithProfile();
  if (!session.user || session.profile?.blocked)
    return Response.json({ error: "Authentication required" }, { status: 401 });
  if (!session.profile)
    return Response.json({ error: "Account permissions unavailable. Please retry." }, { status: 503 });
  const admin = new URL(request.url).searchParams.get("admin") === "true";
  if (admin && !isPlatformAdmin(session.profile?.role))
    return Response.json({ error: "Forbidden" }, { status: 403 });
  let query = session.supabase
    .from("support_tickets")
    .select(
      "id,user_id,order_id,subject,description,reply,status,priority,created_at",
    )
    .order("created_at", { ascending: false })
    .limit(100);
  if (!admin) query = query.eq("user_id", session.user.id);
  const { data, error } = await query;
  return error
    ? Response.json({ error: "Support is unavailable." }, { status: 503 })
    : Response.json({ tickets: data });
}
export async function POST(request: Request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const limit = await rateLimit({
    key: `support:${getClientIp(request)}`,
    limit: 5,
    windowMs: 60000,
  });
  if (!limit.allowed)
    return Response.json(
      { error: "Please wait before sending another ticket." },
      { status: 429 },
    );
  const session = await getCurrentUserWithProfile();
  if (!session.user || session.profile?.blocked)
    return Response.json({ error: "Authentication required" }, { status: 401 });
  if (!session.profile)
    return Response.json({ error: "Account permissions unavailable. Please retry." }, { status: 503 });
  try {
    const payload = z
      .object({
        subject: z.string().trim().min(3).max(160),
        description: z.string().trim().min(10).max(5000),
        priority: z.enum(["low", "normal", "high", "urgent"]),
        order_id: z.union([z.uuid(), z.null()]),
      })
      .strict()
      .parse(await request.json());
    if (payload.order_id) {
      const { data } = await session.supabase
        .from("orders")
        .select("id")
        .eq("id", payload.order_id)
        .eq("user_id", session.user.id)
        .maybeSingle();
      if (!data)
        return Response.json({ error: "Order unavailable." }, { status: 403 });
    }
    const { error } = await session.supabase
      .from("support_tickets")
      .insert({ ...payload, user_id: session.user.id });
    return error
      ? Response.json({ error: "Could not create ticket." }, { status: 503 })
      : Response.json({ ok: true }, { status: 201 });
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
}
export async function PATCH(request: Request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const session = await getCurrentUserWithProfile();
  if (
    !session.user ||
    session.profile?.blocked ||
    !isPlatformAdmin(session.profile?.role)
  )
    return Response.json({ error: "Forbidden" }, { status: 403 });
  try {
    const payload = z
      .object({
        id: z.uuid(),
        reply: z.string().trim().max(5000),
        status: z.enum(["open", "pending", "resolved", "closed"]),
      })
      .strict()
      .parse(await request.json());
    const { error } = await session.supabase.rpc("respond_to_support", {
      ticket: payload.id,
      response: payload.reply,
      state: payload.status,
    });
    return error
      ? Response.json({ error: "Could not update ticket." }, { status: 503 })
      : Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
}
