import { Webhook } from "svix";
import { z } from "zod";

const eventTypes = ["email.sent", "email.delivered", "email.delivery_delayed", "email.bounced", "email.complained", "email.failed", "email.suppressed"] as const;
const eventSchema = z.object({
  type: z.enum(eventTypes), created_at: z.iso.datetime({ offset: true }),
  data: z.object({ email_id: z.string().regex(/^[a-zA-Z0-9_-]{1,200}$/) }),
});

export function verifyEmailWebhook(raw: string, headers: Headers, secret: string) {
  const id = headers.get("svix-id") ?? "";
  if (!/^[a-zA-Z0-9_-]{1,200}$/.test(id)) throw new Error("invalid_webhook");
  new Webhook(secret).verify(raw, {
    "svix-id": id,
    "svix-timestamp": headers.get("svix-timestamp") ?? "",
    "svix-signature": headers.get("svix-signature") ?? "",
  });
  // Svix 2 verifies without parsing. Parse only after validating these exact signed bytes.
  const verified: unknown = JSON.parse(raw);
  const type = z.object({ type: z.string() }).parse(verified).type;
  if (!eventTypes.includes(type as typeof eventTypes[number])) return null;
  const event = eventSchema.parse(verified);
  return { event_id: id, provider_id: event.data.email_id, event_type: event.type, occurred_at: event.created_at };
}
