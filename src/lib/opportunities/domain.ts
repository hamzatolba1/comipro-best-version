import { z } from "zod";
import { phoneSchema } from "../recruitment/domain.ts";

const text = (min: number, max: number) => z.string().trim().min(min).max(max).refine((v) => !/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v));
export const localizedText = z.object({ fr: text(2, 12000), en: text(2, 12000).optional(), ar: text(2, 12000) }).strict();
export const portalConfigurationSchema = z.object({
  open: z.boolean(), accept_applications: z.boolean(), registration_enabled: z.boolean(),
  maintenance: z.boolean(), manual_approval: z.literal(true), privacy_contact: z.union([z.literal(""), z.email()]),
  maintenance_message: localizedText,
}).strict().refine((v) => !v.open || !!v.privacy_contact, { path: ["privacy_contact"] });
export type PortalConfiguration = z.infer<typeof portalConfigurationSchema>;
export const closedPortal: PortalConfiguration = {
  open: false, accept_applications: false, registration_enabled: false, maintenance: false,
  manual_approval: true, privacy_contact: "",
  maintenance_message: { fr: "Les nouvelles demandes sont actuellement fermées. Les membres peuvent consulter leur compte.", en: "New requests are currently closed. Members can still access their accounts.", ar: "طلبات العضوية الجديدة مغلقة حاليًا. يمكن للأعضاء الاطلاع على حساباتهم." },
};
export function acceptsApplications(config: PortalConfiguration) {
  return config.open && !config.maintenance && config.accept_applications;
}
export const portalApplicationStatuses = ["pending", "reviewing", "information_requested", "approved", "rejected"] as const;
export const portalApplicationSchema = z.object({
  request_id: z.uuid(), token: z.string().regex(/^[a-f0-9]{64}$/), full_name: text(2, 120),
  email: z.email().max(254).transform((v) => v.toLowerCase()), phone: phoneSchema,
  city: text(2, 100), country: text(2, 100), username: z.string().trim().toLowerCase().regex(/^[a-z][a-z0-9_]{2,29}$/),
  membership_number: z.string().trim().toUpperCase().regex(/^([A-Z0-9-]{3,40})?$/),
  message: text(0, 4000), language: z.enum(["fr", "en", "ar"]), consent: z.literal(true),
}).strict();
export const portalReviewSchema = z.object({
  id: z.uuid(), expected_status: z.enum(portalApplicationStatuses), status: z.enum(portalApplicationStatuses),
  public_reply: text(0, 2000), internal_notes: text(0, 5000),
}).strict();
export const portalContentKinds = ["opportunity", "announcement", "product", "resource"] as const;
export const portalContentStatuses = ["draft", "published", "archived"] as const;
export const portalContentSchema = z.object({
  id: z.uuid().optional(), expected_updated_at: z.iso.datetime({ offset: true }).optional(),
  kind: z.enum(portalContentKinds), title: localizedText, body: localizedText,
  visibility: z.enum(["public", "members"]), status: z.enum(portalContentStatuses),
  file_path: z.string().max(500).regex(/^([a-f0-9-]{36}\/[a-f0-9-]{36}\.(pdf|png|jpg|webp|zip))?$/),
}).strict().refine((v) => !v.file_path || v.visibility === "members", { path: ["visibility"] });
export type PortalContent = Omit<z.infer<typeof portalContentSchema>, "expected_updated_at"> & { id: string; created_at: string; updated_at: string };
