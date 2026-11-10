import { z } from "zod";
export const directoryFilters = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),
  search: z.string().trim().max(100).default(""),
  status: z.enum(["all", "active", "blocked"]).default("all"),
  sort: z.enum(["newest", "oldest", "name"]).default("newest"),
  id: z.uuid().optional(),
});
export const conversationFilters = z
  .object({
    page: z.coerce.number().int().min(1).max(100000).default(1),
    search: z.string().trim().max(100).default(""),
    order: z.uuid().optional(),
    before: z.iso.datetime({ offset: true }).optional(),
    beforeId: z.uuid().optional(),
  })
  .refine((value) => Boolean(value.before) === Boolean(value.beforeId));
export const sendMessageSchema = z.object({
  order: z.uuid(),
  body: z.string().trim().min(1).max(5000),
  requestKey: z.uuid(),
});
export const readMessageSchema = z.object({
  order: z.uuid(),
  through: z.uuid(),
});
export const safeSearch = (value: string) =>
  value.replace(/[^\p{L}\p{N}@.+ -]/gu, "").trim();
