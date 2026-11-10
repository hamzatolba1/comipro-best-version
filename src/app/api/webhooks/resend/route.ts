import { JsonBodyError, readRequestText } from "@/lib/security/json-body";
import { verifyEmailWebhook } from "@/lib/recruitment/email-webhook";
import { createPrivilegedClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export async function POST(request: Request) {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (!secret || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return Response.json({ error: "unavailable" }, { status: 503 });
  let raw: string;
  try { raw = await readRequestText(request, 65_536); }
  catch (error) { return Response.json({ error: "invalid" }, { status: error instanceof JsonBodyError ? error.status : 400 }); }
  let event;
  try { event = verifyEmailWebhook(raw, request.headers, secret); }
  catch { return Response.json({ error: "invalid_signature" }, { status: 401 }); }
  if (!event) return Response.json({ received: true });
  try {
    const { error } = await createPrivilegedClient().rpc("record_recruitment_email_event", event);
    if (error) {
      console.error("[comipro:email-webhook]", { code: "event_persistence_failed" });
      return Response.json({ error: "unavailable" }, { status: 503 });
    }
    return Response.json({ received: true });
  } catch { return Response.json({ error: "unavailable" }, { status: 503 }); }
}
