import { z } from "zod";

const optionalText = (max: number) => z.string().trim().max(max).optional();
export const safeWebUrl = z.string().trim().max(500).url().refine((value) => {
  const url = new URL(value);
  return url.protocol === "https:" && !url.username && !url.password;
}, "Use an HTTPS URL without credentials.");

export const contactRequestSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180),
  phone: optionalText(80),
  company: optionalText(140),
  country: optionalText(80),
  inquiryType: z.enum(["service_request", "support", "partnership", "billing", "general"]).optional(),
  subject: z.string().trim().min(1).max(160),
  message: z.string().trim().min(10).max(3000),
  consent: z.literal(true),
});

export const trackingRequestSchema = z.object({
  reference: z.string().trim().min(1).max(40),
  email: z.string().trim().email().max(180),
});

export const orderRequestSchema = z.object({
  service_id: z.uuid().optional(),
  service_slug: z.string().trim().min(1).max(160).regex(/^[a-z0-9-]+$/).optional(),
  country: optionalText(80).nullable(),
  city: optionalText(120).nullable(),
  requirements: z.string().trim().min(10).max(5000),
  payment_method: z.enum(["cash", "bank_transfer"]).default("cash"),
  payment_proof_url: z.union([safeWebUrl, z.literal("")]).nullable().optional(),
}).refine((value) => Boolean(value.service_id || value.service_slug));

const textList = z.union([z.string().max(10000), z.array(z.string().trim().max(500)).max(50)]);
const nullableUrl = z.union([safeWebUrl, z.literal("")]).nullable().optional();
export const serviceMutationSchema = z.object({
  id: z.uuid().optional(),
  slug: z.string().trim().min(1).max(80).optional(),
  title: z.string().trim().min(1).max(160).optional(),
  service_type: z.enum(["online", "offline", "rental"]).optional(),
  category: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().min(20).max(10000).optional(),
  image_url: nullableUrl,
  external_url: nullableUrl,
  price_from: z.string().trim().min(1).max(160).optional(),
  delivery: z.string().trim().min(1).max(160).optional(),
  countries: textList.optional(),
  features: textList.optional(),
  benefits: textList.optional(),
  process: textList.optional(),
  enabled: z.boolean().optional(),
  featured: z.boolean().optional(),
});

export const userMutationSchema = z.object({
  id: z.uuid(),
  role: z.enum(["client", "recruitment_manager", "admin", "super_admin"]).optional(),
  blocked: z.boolean().optional(),
  recruitment_can_update: z.boolean().optional(),
  expected: z.object({ role: z.enum(["client", "recruitment_manager", "admin", "super_admin"]), blocked: z.boolean(), recruitment_can_update: z.boolean() }).strict().optional(),
}).strict().refine((value) => value.role !== undefined || value.blocked !== undefined || value.recruitment_can_update !== undefined);
