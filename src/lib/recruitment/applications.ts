import { z } from "zod";
import { phoneSchema } from "./domain.ts";

export const applicationCategories = [
  "digital",
  "field",
  "commercial",
  "spontaneous",
] as const;
export const applicationStatuses = [
  "new",
  "reviewing",
  "shortlisted",
  "accepted",
  "rejected",
] as const;
export const categoryLabels = {
  digital: "Services digitaux",
  field: "Services terrain",
  commercial: "Commercial et relation client",
  spontaneous: "Candidature spontanée",
};
export const statusLabels = {
  new: "Nouveau",
  reviewing: "En cours d’examen",
  shortlisted: "Présélectionné",
  accepted: "Accepté",
  rejected: "Refusé",
};
const safeText = (min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min)
    .max(max)
    .refine((v) => !/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v));
export const applicationSchema = z
  .object({
    submission_id: z.uuid(),
    full_name: safeText(2, 120),
    phone: phoneSchema,
    email: z.union([
      z.literal(""),
      z
        .email()
        .max(254)
        .transform((v) => v.toLowerCase()),
    ]).default(""),
    city: safeText(2, 100),
    category: z.enum(applicationCategories),
    experience: safeText(0, 4000),
    motivation: safeText(0, 4000),
    consent: z.literal(true),
    language: z.enum(["fr", "en", "ar"]).default("fr"),
  })
  .strict();
export const applicationUpdateSchema = z
  .object({
    id: z.uuid(),
    expected_status: z.enum(applicationStatuses),
    status: z.enum(applicationStatuses),
    notes: safeText(0, 5000),
  })
  .strict();
export const applicationFiltersSchema = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  search: z.string().max(100).default(""),
  status: z.enum(applicationStatuses).optional(),
  category: z.enum(applicationCategories).optional(),
  since: z.iso.datetime().optional(),
  until: z.iso.datetime().optional(),
  sort: z.enum(["newest", "oldest", "name"]).default("newest"),
  id: z.uuid().optional(),
});
export const applicationConsent =
  "J’accepte que COMIPRO utilise ces informations pour examiner ma candidature et me contacter au sujet de celle-ci. Je peux demander l’accès, la rectification ou la suppression de mes données via la page Contact.";
export const applicationConsentArabic = "أوافق على استخدام COMIPRO لهذه المعلومات لمراجعة طلب ترشحي والتواصل معي بشأنه. يمكنني طلب الاطلاع على بياناتي أو تصحيحها أو حذفها عبر صفحة التواصل.";
export const applicationConsentEnglish = "I agree that COMIPRO may use this information to review my application and contact me about it. I may request access, correction, or deletion of my data through the Contact page.";
export const applicationConsentVersion = "comipro-recruitment-2026-10-23";
export type Application = {
  id: string;
  full_name: string;
  phone: string;
  email: string;
  city: string;
  category: (typeof applicationCategories)[number];
  experience: string;
  motivation: string;
  status: (typeof applicationStatuses)[number];
  notes: string;
  created_at: string;
  updated_at: string;
};
