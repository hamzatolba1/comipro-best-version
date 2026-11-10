import { getCurrentUserWithProfile } from "@/lib/auth/server";
import { isPlatformAdmin } from "@/lib/auth/roles";
import {
  conversationFilters,
  sendMessageSchema,
  readMessageSchema,
  safeSearch,
} from "@/lib/validation/operations";
import { assertSameOrigin } from "@/lib/security/request-guards";
import {
  readJsonBody,
  jsonBodyErrorResponse,
  JsonBodyError,
} from "@/lib/security/json-body";
import { getClientIp, rateLimit } from "@/lib/security/rate-limit";

const reply = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
async function session() {
  const value = await getCurrentUserWithProfile();
  return {
    ...value,
    denied: !value.user
      ? reply({ error: "Authentication required." }, 401)
      : !value.profile ? reply({ error: "Account permissions unavailable." }, 503)
      : value.profile?.blocked
        ? reply({ error: "Account unavailable." }, 403)
        : null,
  };
}

export async function GET(request: Request) {
  try {
    const current = await session();
    if (current.denied) return current.denied;
    const parsed = conversationFilters.safeParse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    if (!parsed.success)
      return reply({ error: "Invalid conversation filters." }, 400);
    const f = parsed.data;
    if (f.order) {
      const { data: order, error: orderError } = await current.supabase
        .from("orders")
        .select("id,service_title,order_reference,status,user_id")
        .eq("id", f.order)
        .maybeSingle();
      if (orderError)
        return reply({ error: "Could not load conversation." }, 503);
      if (!order) return reply({ error: "Conversation not found." }, 404);
      let query = current.supabase
        .from("messages")
        .select("id,body,sender_id,created_at,read")
        .eq("order_id", f.order)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(51);
      if (f.before && f.beforeId)
        query = query.or(
          `created_at.lt.${f.before},and(created_at.eq.${f.before},id.lt.${f.beforeId})`,
        );
      const { data, error } = await query;
      if (error) return reply({ error: "Could not load messages." }, 503);
      return reply({
        order,
        messages: (data ?? []).slice(0, 50).reverse(),
        hasOlder: (data?.length ?? 0) > 50,
        userId: current.user!.id,
      });
    }
    let query = current.supabase
      .from("orders")
      .select("id,service_title,order_reference,status,user_id,created_at", {
        count: "exact",
      });
    if (!isPlatformAdmin(current.profile?.role))
      query = query.eq("user_id", current.user!.id);
    const search = safeSearch(f.search);
    if (search)
      query = query.or(
        `service_title.ilike.%${search}%,order_reference.ilike.%${search}%`,
      );
    const { data, error, count } = await query
      .order("created_at", { ascending: false })
      .order("id")
      .range((f.page - 1) * 25, f.page * 25 - 1);
    if (error) return reply({ error: "Could not load conversations." }, 503);
    const { data: counts, error: countError } = await current.supabase.rpc(
      "order_unread_counts",
      { targets: (data ?? []).map((row) => row.id) },
    );
    if (countError)
      return reply({ error: "Messaging database setup is required." }, 503);
    const unread = new Map(
      ((counts as { order_id: string; unread: number }[]) ?? []).map((row) => [
        row.order_id,
        Number(row.unread),
      ]),
    );
    return reply({
      items: (data ?? []).map((row) => ({
        ...row,
        unread: unread.get(row.id) ?? 0,
      })),
      total: count ?? 0,
      userId: current.user!.id,
    });
  } catch {
    console.error(JSON.stringify({ event: "messages_load_failed" }));
    return reply({ error: "Messaging is temporarily unavailable." }, 503);
  }
}

export async function POST(request: Request) {
  const denied = assertSameOrigin(request);
  if (denied) return denied;
  try {
    const current = await session();
    if (current.denied) return current.denied;
    const limit = await rateLimit({
      key: `message:${current.user!.id}:${getClientIp(request)}`,
      limit: 30,
      windowMs: 60_000,
    });
    if (!limit.allowed)
      return reply(
        { error: "Please wait before sending another message." },
        429,
      );
    const parsed = sendMessageSchema.safeParse(await readJsonBody(request));
    if (!parsed.success)
      return reply(
        {
          error:
            "A conversation and a message of 1-5000 characters are required.",
        },
        400,
      );
    const { data, error } = await current.supabase.rpc("send_order_message", {
      target: parsed.data.order,
      content: parsed.data.body,
      retry_key: parsed.data.requestKey,
    });
    if (error)
      return reply(
        { error: "Could not send this message." },
        error.code === "42501" ? 403 : error.code === "23505" ? 409 : 503,
      );
    return reply({ message: data }, 201);
  } catch (error) {
    if (error instanceof JsonBodyError) return jsonBodyErrorResponse(error);
    console.error(JSON.stringify({ event: "message_send_failed" }));
    return reply({ error: "Messaging is temporarily unavailable." }, 503);
  }
}

export async function PATCH(request: Request) {
  const denied = assertSameOrigin(request);
  if (denied) return denied;
  try {
    const current = await session();
    if (current.denied) return current.denied;
    const parsed = readMessageSchema.safeParse(await readJsonBody(request));
    if (!parsed.success) return reply({ error: "Invalid read position." }, 400);
    const { error } = await current.supabase.rpc("mark_order_messages_read", {
      target: parsed.data.order,
      through_id: parsed.data.through,
    });
    if (error)
      return reply(
        { error: "Could not update read state." },
        error.code === "42501" ? 403 : 503,
      );
    return reply({ ok: true });
  } catch (error) {
    if (error instanceof JsonBodyError) return jsonBodyErrorResponse(error);
    console.error(JSON.stringify({ event: "message_read_state_failed" }));
    return reply({ error: "Messaging is temporarily unavailable." }, 503);
  }
}
