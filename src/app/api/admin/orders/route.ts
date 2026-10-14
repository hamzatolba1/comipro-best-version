import { logAdminActivity, requireAdminApi } from "@/lib/auth/server";
import {
  canTransitionOrder,
  isOrderStatus,
  type OrderStatus,
} from "@/lib/orders/status";
import { cleanText } from "@/lib/validation/shared";
import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/security/request-guards";

export async function GET(request: Request) {
  const session = await requireAdminApi();
  if (session.error) {
    return NextResponse.json(
      { error: session.error },
      { status: session.status },
    );
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const search = searchParams
    .get("search")
    ?.replace(/[^\p{L}\p{N} -]/gu, "")
    .trim()
    .slice(0, 100);
  const requestedLimit = Number(searchParams.get("limit") ?? 50);
  const limit = Number.isFinite(requestedLimit)
    ? Math.max(1, Math.min(Math.floor(requestedLimit), 100))
    : 50;

  let query = session.supabase
    .from("orders")
    .select(
      "id, user_id, order_reference, service_title, service_slug, service_type, country, city, requirements, status, payment_method, payment_status, payment_proof_url, created_at, updated_at",
    )
    .order("created_at", { ascending: false })
    .limit(limit);

  if (status && isOrderStatus(status)) {
    query = query.eq("status", status);
  }

  if (search) {
    query = query.or(
      `service_title.ilike.%${search}%,requirements.ilike.%${search}%,country.ilike.%${search}%,city.ilike.%${search}%`,
    );
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ orders: data ?? [] });
}

export async function PATCH(request: Request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const session = await requireAdminApi();
  if (session.error || !session.user) {
    return NextResponse.json(
      { error: session.error },
      { status: session.status },
    );
  }

  const body = (await request.json()) as {
    orderId?: string;
    status?: string;
    note?: string;
    visibleToClient?: boolean;
  };

  if (!body.orderId || !isOrderStatus(body.status)) {
    return NextResponse.json(
      { error: "Valid order ID and status are required." },
      { status: 400 },
    );
  }

  const { data: currentOrder, error: loadError } = await session.supabase
    .from("orders")
    .select("id, user_id, status, service_title")
    .eq("id", body.orderId)
    .single();

  if (loadError || !currentOrder) {
    return NextResponse.json(
      { error: loadError?.message ?? "Order not found." },
      { status: 404 },
    );
  }

  const fromStatus = currentOrder.status as OrderStatus;
  if (
    !isOrderStatus(fromStatus) ||
    !canTransitionOrder(fromStatus, body.status)
  ) {
    return NextResponse.json(
      {
        error: `Invalid status transition from ${currentOrder.status} to ${body.status}.`,
      },
      { status: 409 },
    );
  }

  const { data: order, error: updateError } = await session.supabase
    .from("orders")
    .update({ status: body.status, updated_at: new Date().toISOString() })
    .eq("id", body.orderId)
    .eq("status", currentOrder.status)
    .select("id, user_id, service_title, status, updated_at")
    .single();

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  await session.supabase.from("order_events").insert({
    order_id: body.orderId,
    actor_id: session.user.id,
    event_type: "status_changed",
    from_status: currentOrder.status,
    to_status: body.status,
    note: cleanText(body.note, 1000) || null,
    visible_to_client: body.visibleToClient ?? true,
  });

  await session.supabase.from("notifications").insert({
    user_id: currentOrder.user_id,
    audience: "client",
    type: "order_status",
    title: "Order status updated",
    body: `${currentOrder.service_title ?? "Your order"} is now ${body.status.replace("_", " ")}.`,
    href: "/dashboard/orders",
    metadata: { order_id: body.orderId, status: body.status },
  });

  await logAdminActivity("order.status_update", "order", body.orderId, {
    from: currentOrder.status,
    to: body.status,
  });

  return NextResponse.json({ order });
}
