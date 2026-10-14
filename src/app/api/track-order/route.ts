import { isEmail, cleanText } from "@/lib/validation/shared";
import { createClient } from "@/lib/supabase/server";
import { getClientIp, rateLimit } from "@/lib/security/rate-limit";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limited = await rateLimit({ key: `track-order:${ip}`, limit: 10, windowMs: 60_000 });

  if (!limited.allowed) {
    return NextResponse.json({ error: "Too many tracking attempts. Please wait a minute and try again." }, { status: 429 });
  }

  const supabase = await createClient();
  const body = (await request.json()) as { reference?: string; email?: string };
  const reference = cleanText(body.reference, 40).toUpperCase();
  const email = cleanText(body.email, 180).toLowerCase();

  if (!reference || !isEmail(email)) {
    return NextResponse.json({ error: "Order reference and email are required." }, { status: 400 });
  }

  const { data, error } = await supabase.rpc("track_order_public", {
    lookup_reference: reference,
    lookup_email: email,
  });

  if (error) {
    return NextResponse.json({ error: "Tracking is temporarily unavailable." }, { status: 500 });
  }

  const result = Array.isArray(data) ? data[0] : data;
  if (!result) {
    return NextResponse.json({ error: "No order found for that reference and email." }, { status: 404 });
  }

  return NextResponse.json({ order: result });
}
