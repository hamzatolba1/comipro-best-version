import { z } from "zod";
import { isPossiblePhoneNumber } from "libphonenumber-js/min";

export const interests = ["products", "opportunity", "both"] as const;
export const followUpStatuses = [
  "new",
  "contacted",
  "follow_up",
  "joined",
  "not_interested",
] as const;
export const memberStatuses = [
  "pending",
  "active",
  "rejected",
  "suspended",
] as const;
export type RecruitmentLanguage = "ar" | "en" | "fr";
const text = (min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min)
    .max(max)
    .refine((v) => !/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v));
export const phoneSchema = z
  .string()
  .trim()
  .regex(/^\+[1-9]\d{7,14}$/)
  .refine((value) => isPossiblePhoneNumber(value));
export const leadSchema = z
  .object({
    full_name: text(2, 120),
    phone: phoneSchema,
    city: text(2, 100),
    country: text(2, 100),
    email: z.union([z.literal(""), z.email().max(254)]).optional(),
    consent: z.literal(true),
    language: z.enum(["ar", "en", "fr"]),
  })
  .strict();
export const registrationSchema = z
  .object({
    full_name: text(2, 120),
    username: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z][a-z0-9_]{2,29}$/),
    city: text(2, 100),
    phone: phoneSchema,
    email: z
      .email()
      .max(254)
      .transform((v) => v.toLowerCase()),
    membership_number: z
      .string()
      .trim()
      .max(40)
      .refine((value) => value === "" || /^[A-Z0-9-]{3,40}$/i.test(value))
      .transform((value) => value.toUpperCase())
      .default(""),
    password: z.string().min(12).max(128),
    language: z.enum(["ar", "en", "fr"]),
  })
  .strict();
export function youtubeId(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    const host = url.hostname.toLowerCase();
    const id =
      host === "youtu.be"
        ? url.pathname.slice(1)
        : [
              "youtube.com",
              "www.youtube.com",
              "www.youtube-nocookie.com",
            ].includes(host)
          ? url.searchParams.get("v") ||
            url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)$/)?.[1]
          : null;
    return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}
export function promotionVideoEmbedUrl(value: string) {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:") return null;
    const host = url.hostname.toLowerCase();
    const videoId = youtubeId(value);
    if (videoId) return `https://www.youtube-nocookie.com/embed/${videoId}`;
    if (!["vimeo.com", "www.vimeo.com", "player.vimeo.com"].includes(host))
      return null;
    const id = url.pathname.match(/^\/(?:video\/)?([0-9]{6,12})\/?$/)?.[1];
    return id ? `https://player.vimeo.com/video/${id}` : null;
  } catch {
    return null;
  }
}
export const memberPromotionCreateSchema = z
  .object({
    media_kind: z.enum(["image", "video"]),
    storage_path: z.string().max(140).optional(),
    external_url: z.string().url().max(500).optional(),
    caption: z.string().trim().max(160).default(""),
  })
  .strict()
  .refine(
    (value) =>
      (value.storage_path ? 1 : 0) + (value.external_url ? 1 : 0) === 1,
    { path: ["storage_path"] },
  )
  .refine(
    (value) =>
      value.media_kind === "image"
        ? !!value.storage_path && !value.external_url
        : value.external_url
          ? !!promotionVideoEmbedUrl(value.external_url)
          : !!value.storage_path,
    { path: ["media_kind"] },
  );
export const memberPromotionUpdateSchema = z
  .object({
    id: z.uuid(),
    caption: z.string().trim().max(160).optional(),
    is_enabled: z.boolean().optional(),
    is_published: z.boolean().optional(),
    is_presentation: z.boolean().optional(),
    sort_order: z.number().int().min(0).max(1000).optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).some((key) => key !== "id"), {
    path: ["id"],
  });
export type MemberPromotionKind = "image" | "video";
export type PublicMemberPromotion = {
  id: string;
  media_kind: MemberPromotionKind;
  url: string;
  embed_url: string | null;
  caption: string;
  is_presentation: boolean;
  sort_order: number;
};

export function localizedRecruitmentValue(
  value: { ar: string; en?: string; fr: string },
  language: RecruitmentLanguage,
) {
  return value[language] || value.fr;
}

const localized = z.object({
  ar: text(2, 3000),
  en: text(2, 3000).optional(),
  fr: text(2, 3000),
});
export const settingsSchema = z
  .object({
    published: z.boolean(),
    platform_name: text(2, 80),
    viewing_threshold: z.number().min(0).max(100),
    allow_fallback: z.boolean(),
    image_url: z.union([
      z.literal(""),
      z.url().refine((v) => {
        const url = new URL(v);
        return (
          url.protocol === "https:" &&
          (["images.unsplash.com", "res.cloudinary.com"].includes(
            url.hostname,
          ) ||
            url.hostname.endsWith(".supabase.co"))
        );
      }),
    ]),
    privacy_contact: z.email(),
    consent_version: text(1, 80),
    headline: localized,
    description: localized,
    question: localized,
    cta: localized,
    thanks: localized,
    consent: localized,
    privacy: localized,
    options: z.object({
      products: localized,
      opportunity: localized,
      both: localized,
    }),
  })
  .strict();
export type RecruitmentSettings = z.infer<typeof settingsSchema>;
export type Member = {
  user_id: string;
  full_name: string;
  username: string;
  city: string;
  phone: string;
  email: string;
  membership_number: string | null;
  status: (typeof memberStatuses)[number];
  referral_slug: string;
  created_at: string;
  approved_at: string | null;
  language: RecruitmentLanguage;
};
export type Lead = {
  id: string;
  member_id: string;
  full_name: string;
  phone: string;
  email: string | null;
  city: string;
  country: string;
  interest: (typeof interests)[number];
  status: (typeof followUpStatuses)[number];
  notes: string;
  duplicate_suspect: boolean;
  created_at: string;
  consent_at: string;
  consent_version: string;
  language: RecruitmentLanguage;
};
export function csvCell(value: unknown) {
  const input = String(value ?? "");
  const safe = /^[\s]*[=+@-]/.test(input) ? `'${input}` : input;
  return `"${safe.replaceAll('"', '""')}"`;
}
