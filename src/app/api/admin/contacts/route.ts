import { requireAdminApi } from "@/lib/auth/server";
import { assertSameOrigin } from "@/lib/security/request-guards";
import { readJsonBody, jsonBodyErrorResponse } from "@/lib/security/json-body";
import { safeSearch } from "@/lib/validation/operations";
import { z } from "zod";
const states = ["new", "reviewing", "replied", "closed"] as const;
const reply = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
export async function GET(request: Request) {
  const session = await requireAdminApi();
  if (session.error) return reply({ error: session.error }, session.status);
  const parsed = z.object({ page: z.coerce.number().int().min(1).max(10000).default(1), search: z.string().max(100).default(""), status: z.enum(states).optional() }).safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) return reply({ error: "Invalid contact filters." }, 400);
  const { page, status } = parsed.data;
  let query = session.supabase.from("contact_submissions").select("id,name,email,phone,country,inquiry_type,company,subject,message,status,created_at", { count: "exact" }).order("created_at", { ascending: false }).order("id");
  const search = safeSearch(parsed.data.search);
  if (search) query = query.or(`name.ilike.%${search}%,email.ilike.%${search}%,subject.ilike.%${search}%`);
  if (status) query = query.eq("status", status);
  const { data, error, count } = await query.range((page - 1) * 25, page * 25 - 1);
  return error ? reply({ error: "Could not load contact messages. Please retry." }, 503) : reply({ items: data, total: count });
}
export async function PATCH(request: Request) {
  const denied = assertSameOrigin(request);
  if (denied) return denied;
  const session = await requireAdminApi();
  if (session.error) return reply({ error: session.error }, session.status);
  try {
    const parsed = z.object({ id: z.uuid(), expected: z.enum(states), status: z.enum(states) }).strict().safeParse(await readJsonBody(request));
    if (!parsed.success) return reply({ error: "Invalid contact status." }, 400);
    const { data, error } = await session.supabase.rpc("review_contact_submission", { target: parsed.data.id, expected_state: parsed.data.expected, next_state: parsed.data.status });
    return error ? reply({ error: "The message could not be updated. Refresh and try again." }, error.code === "40001" ? 409 : 503) : reply({ contact: data });
  } catch (error) { return jsonBodyErrorResponse(error); }
}
