import { createClient } from "@/lib/supabase/server";
import { getPublicServiceBySlug } from "@/lib/services/dynamic";
import { assertSameOrigin } from "@/lib/security/request-guards";
import { getClientIp, rateLimit } from "@/lib/security/rate-limit";
import { createOrderReference } from "@/lib/orders/status";
import { cleanText } from "@/lib/validation/shared";
import { NextResponse } from "next/server";
import { readJsonBody, jsonBodyErrorResponse } from "@/lib/security/json-body";
import { orderRequestSchema } from "@/lib/validation/requests";
import { createHash } from "node:crypto";
import { z } from "zod";

type OrderPayload = {
  service_id?: string;
  service_slug?: string;
  service_title?: string;
  service_type?: string;
  country?: string | null;
  city?: string | null;
  requirements?: string;
  payment_method?: "cash" | "bank_transfer";
  payment_proof_url?: string | null;
};

const allowedStatuses = new Set(["online", "offline", "rental"]);

export async function POST(request: Request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const limit = await rateLimit({
    key: `orders:${getClientIp(request)}`,
    limit: 10,
    windowMs: 60000,
  });
  if (!limit.allowed)
    return NextResponse.json(
      { error: "Please wait before ordering again." },
      { status: 429 },
    );
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json(
      { error: "Please login to place an order." },
      { status: 401 },
    );
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("blocked")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile || profile.blocked)
    return NextResponse.json(
      { error: "Account unavailable." },
      { status: 403 },
    );
  let body: OrderPayload;
  try {
    const parsed = orderRequestSchema.safeParse(await readJsonBody(request));
    if (!parsed.success) return NextResponse.json({ error: "Please check the service, request details and payment information." }, { status: 400 });
    body = parsed.data;
  } catch (error) {
    return jsonBodyErrorResponse(error);
  }
  const catalogService = body.service_slug
    ? await getPublicServiceBySlug(body.service_slug)
    : null;
  let legacyService: { title: string } | null = null;
  if (body.service_id && !body.service_slug) {
    const { data } = await supabase
      .from("services")
      .select("title")
      .eq("id", body.service_id)
      .maybeSingle();
    legacyService = data;
  }
  if (
    (!catalogService && !legacyService) ||
    catalogService?.type === "rental"
  ) {
    return NextResponse.json(
      { error: "This service is unavailable for ordering." },
      { status: 400 },
    );
  }
  const serviceTitle = cleanText(
    catalogService?.title || legacyService?.title,
    160,
  );
  const serviceType = catalogService?.type || "online";
  const requirements = cleanText(body.requirements, 5000);

  if (!serviceTitle) {
    return NextResponse.json(
      { error: "Service title is required." },
      { status: 400 },
    );
  }

  if (!allowedStatuses.has(serviceType)) {
    return NextResponse.json(
      { error: "Invalid service type." },
      { status: 400 },
    );
  }

  if (requirements.length < 10) {
    return NextResponse.json(
      { error: "Please describe your request in at least 10 characters." },
      { status: 400 },
    );
  }

  if (
    catalogService?.type === "offline" &&
    (!body.country ||
      !catalogService.countries?.includes(
        body.country as "Morocco" | "France" | "Mauritania",
      ))
  ) {
    return NextResponse.json(
      { error: "This service is unavailable in the selected country." },
      { status: 400 },
    );
  }

  const paymentMethod = body.payment_method ?? "cash";
  if (!["cash", "bank_transfer"].includes(paymentMethod)) {
    return NextResponse.json(
      { error: "Invalid payment method." },
      { status: 400 },
    );
  }

  const requestKey = request.headers.get("idempotency-key");
  if (requestKey && !z.uuid().safeParse(requestKey).success) {
    return NextResponse.json({ error: "Invalid request key." }, { status: 400 });
  }
  const values = {
      user_id: user.id,
      service_id: legacyService ? body.service_id : null,
      service_slug: body.service_slug || catalogService?.slug || null,
      service_title: serviceTitle,
      service_type: serviceType,
      country: cleanText(body.country, 80) || null,
      city: cleanText(body.city, 120) || null,
      requirements,
      status: "submitted",
      payment_method: paymentMethod,
      payment_status:
        paymentMethod === "cash" ? "pending_cash" : "awaiting_proof",
      payment_proof_url: cleanText(body.payment_proof_url, 500) || null,
    };
  const requestHash = createHash("sha256").update(JSON.stringify(values)).digest("hex");
  const priorOrder = async () => {
    if (!requestKey) return null;
    const { data } = await supabase.from("orders").select("*").eq("user_id", user.id).eq("request_key", requestKey).maybeSingle();
    return data;
  };
  const retryResponse = (existing: { request_hash: string }) => existing.request_hash === requestHash
    ? NextResponse.json({ order: existing }, { status: 200 })
    : NextResponse.json({ error: "This request key was already used for different order details." }, { status: 409 });
  const existing = await priorOrder();
  if (existing) return retryResponse(existing);

  const { data: order, error: insertError } = await supabase
    .from("orders")
    .insert({ ...values, order_reference: createOrderReference(), ...(requestKey ? { request_key: requestKey, request_hash: requestHash } : {}) })
    .select()
    .single();

  if (insertError) {
    if (insertError.code === "23505" && requestKey) {
      const duplicate = await priorOrder();
      if (duplicate) return retryResponse(duplicate);
    }
    return NextResponse.json({ error: "Could not create your order. Please try again." }, { status: 500 });
  }

  return NextResponse.json({ order }, { status: 201 });
}
