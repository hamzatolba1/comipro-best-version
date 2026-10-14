import { logAdminActivity, requireAdminApi } from "@/lib/auth/server";
import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/security/request-guards";

const roles = new Set(["admin", "client"]);

export async function GET(request: Request) {
  const session = await requireAdminApi();
  if (session.error) {
    return NextResponse.json({ error: session.error }, { status: session.status });
  }

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search")?.replace(/[^\p{L}\p{N} @._-]/gu, "").trim().slice(0,100);

  let query = session.supabase
    .from("profiles")
    .select("id, full_name, first_name, last_name, email, phone, company_name, country, city, role, blocked, created_at, last_seen_at")
    .order("created_at", { ascending: false })
    .limit(100);

  if (search) {
    query = query.or(`email.ilike.%${search}%,full_name.ilike.%${search}%,company_name.ilike.%${search}%`);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ users: data ?? [] });
}

export async function PATCH(request: Request) {
  const originError = assertSameOrigin(request); if (originError) return originError;
  const session = await requireAdminApi();
  if (session.error) {
    return NextResponse.json({ error: session.error }, { status: session.status });
  }

  const body = await request.json();
  const id = String(body.id ?? "");

  if (!id) {
    return NextResponse.json({ error: "User ID is required." }, { status: 400 });
  }

  const update: Record<string, unknown> = {};
  if ("role" in body && roles.has(String(body.role))) update.role = String(body.role);
  if ("blocked" in body) update.blocked = Boolean(body.blocked);

  const { data, error } = await session.supabase.from("profiles").update(update).eq("id", id).select("*").single();
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await logAdminActivity("user.update", "profile", id, update);

  return NextResponse.json({ user: data });
}
