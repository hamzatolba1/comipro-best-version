import { requireAdminApi } from "@/lib/auth/server";
import {
  canTransitionOrder,
  isOrderStatus,
  type OrderStatus,
} from "@/lib/orders/status";
import { cleanText } from "@/lib/validation/shared";
import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/security/request-guards";
import { z } from "zod";
import { readJsonBody, jsonBodyErrorResponse } from "@/lib/security/json-body";

const transitionSchema = z.object({
  orderId: z.uuid(),
  status: z.string().refine(isOrderStatus),
  expectedStatus: z.string().refine(isOrderStatus).optional(),
  note: z.string().trim().max(1000).optional(),
  visibleToClient: z.boolean().optional(),
});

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
  const page = Math.min(
    100000,
    Math.max(1, Math.floor(Number(searchParams.get("page")) || 1)),
  );

  let query = session.supabase
    .from("orders")
    .select(
      "id, user_id, order_reference, service_title, service_slug, service_type, country, city, requirements, status, payment_method, payment_status, payment_proof_url, created_at, updated_at",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .order("id")
    .range((page - 1) * limit, page * limit - 1);

  if (status && isOrderStatus(status)) {
    query = query.eq("status", status);
  }

  if (search) {
    query = query.or(
      `service_title.ilike.%${search}%,requirements.ilike.%${search}%,country.ilike.%${search}%,city.ilike.%${search}%`,
    );
  }

  const { data, error, count } = await query;
  if (error) {
    return NextResponse.json(
      { error: "Could not load orders." },
      { status: 500 },
    );
  }

  return NextResponse.json(
    { orders: data ?? [], total: count ?? 0 },
    { headers: { "Cache-Control": "private, no-store" } },
  );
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

  let body;
  try {
    const parsed = transitionSchema.safeParse(await readJsonBody(request));
    if (!parsed.success)
      return NextResponse.json(
        { error: "Valid order, status and note are required." },
        { status: 400 },
      );
    body = parsed.data;
  } catch (error) {
    return jsonBodyErrorResponse(error);
  }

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
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const fromStatus = currentOrder.status as OrderStatus;
  if (body.expectedStatus && body.expectedStatus !== fromStatus) {
    return NextResponse.json(
      { error: "This order changed. Refresh before updating it." },
      { status: 409 },
    );
  }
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

  const { data: order, error: updateError } = await session.supabase.rpc(
    "transition_order",
    {
      target: body.orderId,
      expected_state: currentOrder.status,
      next_state: body.status,
      details: cleanText(body.note, 1000),
      client_visible: body.visibleToClient ?? true,
    },
  );

  if (updateError) {
    const conflict =
      updateError.code === "40001" || updateError.code === "22023";
    return NextResponse.json(
      {
        error: conflict
          ? "This order changed. Refresh before updating it."
          : "Could not update this order.",
      },
      { status: conflict ? 409 : 500 },
    );
  }

  return NextResponse.json({ order });
}
