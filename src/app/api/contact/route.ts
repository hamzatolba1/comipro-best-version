import { getClientIp, rateLimit } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { cleanText, isEmail } from "@/lib/validation/shared";
import { NextResponse } from "next/server";
import { createPrivilegedClient } from "@/lib/supabase/admin";
import { assertSameOrigin } from "@/lib/security/request-guards";
import { readJsonBody, jsonBodyErrorResponse } from "@/lib/security/json-body";
import { contactRequestSchema } from "@/lib/validation/requests";
import { z } from "zod";

type ContactPayload = {
  name?: string;
  email?: string;
  phone?: string;
  company?: string;
  country?: string;
  inquiryType?: string;
  subject?: string;
  message?: string;
  consent?: boolean;
};

const inquiryTypes = new Set([
  "service_request",
  "support",
  "partnership",
  "billing",
  "general",
]);

export async function POST(request: Request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const retryKey = request.headers.get("idempotency-key");
  if (retryKey && !z.uuid().safeParse(retryKey).success) return NextResponse.json({ error: "Invalid request key." }, { status: 400 });
  const ip = getClientIp(request);
  const limited = await rateLimit({
    key: `contact:${ip}`,
    limit: 5,
    windowMs: 60_000,
  });

  if (!limited.allowed) {
    return NextResponse.json(
      {
        error:
          "Too many contact submissions. Please wait a minute and try again.",
      },
      { status: 429 },
    );
  }

  const supabase = await createClient();
  let body: ContactPayload;
  try {
    const parsed = contactRequestSchema.safeParse(await readJsonBody(request));
    if (!parsed.success) return NextResponse.json({ error: "Please provide valid contact details and accept the privacy notice." }, { status: 400 });
    body = parsed.data;
  } catch (error) {
    return jsonBodyErrorResponse(error);
  }
  const name = cleanText(body.name, 120);
  const email = cleanText(body.email, 180).toLowerCase();
  const subject = cleanText(body.subject, 160);
  const message = cleanText(body.message, 3000);
  if (body.inquiryType && !inquiryTypes.has(body.inquiryType))
    return NextResponse.json(
      { error: "Invalid inquiry type." },
      { status: 400 },
    );

  if (!name || !isEmail(email) || !subject || message.length < 10) {
    return NextResponse.json(
      {
        error:
          "Please provide your name, valid email, subject, and a clear message.",
      },
      { status: 400 },
    );
  }

  if (body.consent !== true) {
    return NextResponse.json(
      { error: "Please accept the privacy notice before sending." },
      { status: 400 },
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let privileged;
  try {
    privileged = createPrivilegedClient();
  } catch {
    return NextResponse.json(
      { error: "Contact service is not configured." },
      { status: 503 },
    );
  }
  const { data: reference, error } = await privileged.rpc("submit_contact", {
    actor: user?.id ?? null,
    payload: {
      name,
      email,
      phone: cleanText(body.phone, 80) || null,
      country: cleanText(body.country, 80) || null,
      inquiry_type: body.inquiryType || "general",
      request_key: retryKey || null,
      company: cleanText(body.company, 140) || null,
      subject,
      message,
      consent: true,
    },
  });

  if (error) {
    return NextResponse.json(
      { error: "Could not send your message right now." },
      { status: error.code === "23505" ? 409 : 503 },
    );
  }

  return NextResponse.json({ ok: true, reference }, { status: 201 });
}
