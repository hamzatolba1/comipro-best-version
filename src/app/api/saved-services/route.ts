import { getCurrentUserWithProfile } from "@/lib/auth/server";
import { assertSameOrigin } from "@/lib/security/request-guards";
import { getPublicServiceBySlug } from "@/lib/services/dynamic";
import { z } from "zod";
export async function GET() {
  const session = await getCurrentUserWithProfile();
  if (!session.user || session.profile?.blocked)
    return Response.json({ error: "Authentication required" }, { status: 401 });
  if (!session.profile)
    return Response.json({ error: "Account permissions unavailable. Please retry." }, { status: 503 });
  const { data, error } = await session.supabase
    .from("saved_services")
    .select("service_slug")
    .eq("user_id", session.user.id);
  return error
    ? Response.json(
        { error: "Saved services are unavailable." },
        { status: 503 },
      )
    : Response.json({ slugs: (data ?? []).map((row) => row.service_slug) });
}
async function mutate(request: Request, remove: boolean) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const session = await getCurrentUserWithProfile();
  if (!session.user || session.profile?.blocked)
    return Response.json({ error: "Authentication required" }, { status: 401 });
  if (!session.profile)
    return Response.json({ error: "Account permissions unavailable. Please retry." }, { status: 503 });
  try {
    const { slug } = z
      .object({ slug: z.string().regex(/^[a-z0-9-]{1,100}$/) })
      .strict()
      .parse(await request.json());
    if (!remove && !(await getPublicServiceBySlug(slug)))
      return Response.json(
        { error: "This service is unavailable." },
        { status: 404 },
      );
    const result = remove
      ? await session.supabase
          .from("saved_services")
          .delete()
          .eq("user_id", session.user.id)
          .eq("service_slug", slug)
      : await session.supabase
          .from("saved_services")
          .upsert(
            { user_id: session.user.id, service_slug: slug },
            { onConflict: "user_id,service_slug", ignoreDuplicates: true },
          );
    return result.error
      ? Response.json(
          { error: "Could not update saved services." },
          { status: 503 },
        )
      : Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
}
export async function POST(request: Request) {
  return mutate(request, false);
}
export async function DELETE(request: Request) {
  return mutate(request, true);
}
