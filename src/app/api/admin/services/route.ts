import { logAdminActivity, requireAdminApi } from "@/lib/auth/server";
import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/security/request-guards";
import { readJsonBody, jsonBodyErrorResponse } from "@/lib/security/json-body";
import { serviceMutationSchema } from "@/lib/validation/requests";

const serviceTypes = new Set(["online", "offline", "rental"]);
const supportedCountries = new Set(["Morocco", "France", "Mauritania"]);

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function textList(value: unknown) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }

  return String(value ?? "")
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

export async function GET() {
  const session = await requireAdminApi();
  if (session.error) {
    return NextResponse.json({ error: session.error }, { status: session.status });
  }

  const { data, error } = await session.supabase
    .from("service_catalog")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: "Could not load services." }, { status: 500 });
  }

  return NextResponse.json({ services: data ?? [] });
}

export async function POST(request: Request) {
  const originError = assertSameOrigin(request); if (originError) return originError;
  const session = await requireAdminApi();
  if (session.error || !session.user) {
    return NextResponse.json({ error: session.error }, { status: session.status });
  }

  let body;
  try {
    const parsed = serviceMutationSchema.safeParse(await readJsonBody(request));
    if (!parsed.success) return NextResponse.json({ error: "Please check service fields, URLs and boolean settings." }, { status: 400 });
    body = parsed.data;
  } catch (error) {
    return jsonBodyErrorResponse(error);
  }
  const title = String(body.title ?? "").trim();
  const serviceType = String(body.service_type ?? "online");
  const category = String(body.category ?? "").trim();
  const description = String(body.description ?? "").trim();
  const slug = slugify(String(body.slug ?? title));

  if (!title || !slug || !category || description.length < 20) {
    return NextResponse.json({ error: "Title, category, slug, and a 20+ character description are required." }, { status: 400 });
  }

  if (!serviceTypes.has(serviceType)) {
    return NextResponse.json({ error: "Invalid service type." }, { status: 400 });
  }

  const countries = textList(body.countries).filter((country) => supportedCountries.has(country));

  if (serviceType === "offline" && countries.length === 0) {
    return NextResponse.json({ error: "Offline services need at least one supported country." }, { status: 400 });
  }

  const payload = {
    slug,
    title,
    service_type: serviceType,
    category,
    description,
    image_url: String(body.image_url ?? "").trim() || null,
    price_from: String(body.price_from ?? "Quote-based").trim(),
    delivery: String(body.delivery ?? "Custom timeline").trim(),
    countries: serviceType === "offline" ? countries : [],
    features: textList(body.features),
    benefits: textList(body.benefits),
    process: textList(body.process),
    enabled: Boolean(body.enabled ?? true),
    featured: Boolean(body.featured ?? false),
    external_url: String(body.external_url ?? "").trim() || null,
    created_by: session.user.id,
  };

  const { data, error } = await session.supabase.from("service_catalog").insert(payload).select("*").single();

  if (error) {
    return NextResponse.json({ error: "Could not create this service. Check whether its slug is already in use." }, { status: 500 });
  }

  await logAdminActivity("service.create", "service_catalog", data.id, { slug });

  return NextResponse.json({ service: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const originError = assertSameOrigin(request); if (originError) return originError;
  const session = await requireAdminApi();
  if (session.error) {
    return NextResponse.json({ error: session.error }, { status: session.status });
  }

  let body;
  try {
    const parsed = serviceMutationSchema.safeParse(await readJsonBody(request));
    if (!parsed.success) return NextResponse.json({ error: "Please check service fields, URLs and boolean settings." }, { status: 400 });
    body = parsed.data;
  } catch (error) {
    return jsonBodyErrorResponse(error);
  }
  const id = String(body.id ?? "");

  if (!id) {
    return NextResponse.json({ error: "Service ID is required." }, { status: 400 });
  }

  const update: Record<string, unknown> = {};
  for (const key of ["title", "category", "description", "image_url", "price_from", "delivery", "external_url"]) {
    if (key in body) update[key] = String((body as Record<string, unknown>)[key] ?? "").trim() || null;
  }
  if ("service_type" in body && serviceTypes.has(String(body.service_type))) update.service_type = String(body.service_type);
  if ("enabled" in body) update.enabled = Boolean(body.enabled);
  if ("featured" in body) update.featured = Boolean(body.featured);
  if ("features" in body) update.features = textList(body.features);
  if ("benefits" in body) update.benefits = textList(body.benefits);
  if ("process" in body) update.process = textList(body.process);
  if ("countries" in body) update.countries = textList(body.countries).filter((country) => supportedCountries.has(country));

  const { data: current, error: loadError } = await session.supabase.from("service_catalog").select("service_type,countries").eq("id", id).maybeSingle();
  if (loadError) return NextResponse.json({ error: "Could not load this service." }, { status: 500 });
  if (!current) return NextResponse.json({ error: "Service not found." }, { status: 404 });
  const nextType = body.service_type ?? current.service_type;
  const nextCountries = (update.countries ?? current.countries ?? []) as string[];
  if (nextType === "offline" && nextCountries.length === 0) return NextResponse.json({ error: "Offline services need at least one supported country." }, { status: 400 });
  if (nextType !== "offline") update.countries = [];

  const { data, error } = await session.supabase.from("service_catalog").update(update).eq("id", id).select("*").single();

  if (error) {
    return NextResponse.json({ error: "Could not update this service." }, { status: 500 });
  }

  await logAdminActivity("service.update", "service_catalog", id, { fields: Object.keys(update) });

  return NextResponse.json({ service: data });
}
