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
export type RecruitmentLanguage = "ar" | "fr";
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
    language: z.enum(["ar", "fr"]),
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
      .toUpperCase()
      .regex(/^[A-Z0-9-]{3,40}$/),
    password: z.string().min(12).max(128),
    language: z.enum(["ar", "fr"]),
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
const localized = z.object({ ar: text(2, 3000), fr: text(2, 3000) });
export const settingsSchema = z
  .object({
    published: z.boolean(),
    platform_name: text(2, 80),
    video_url: z
      .string()
      .max(500)
      .refine((v) => !v || !!youtubeId(v)),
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
  .strict()
  .refine((v) => !v.published || !!youtubeId(v.video_url), {
    path: ["video_url"],
  });
export type RecruitmentSettings = z.infer<typeof settingsSchema>;
export type Member = {
  user_id: string;
  full_name: string;
  username: string;
  city: string;
  phone: string;
  email: string;
  membership_number: string;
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
