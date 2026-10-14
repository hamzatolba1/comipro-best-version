import {
  catalogServices,
  type CatalogService,
  type Country,
  type ServiceCategory,
  type ServiceType,
} from "@/lib/services/catalog";
import { createClient } from "@/lib/supabase/server";

type ServiceCatalogRow = {
  slug: string;
  title: string;
  service_type: ServiceType;
  category: string;
  description: string;
  image_url: string | null;
  price_from: string | null;
  delivery: string | null;
  countries: string[] | null;
  features: string[] | null;
  benefits: string[] | null;
  process: string[] | null;
  faqs: { q: string; a: string }[] | null;
  featured: boolean | null;
  external_url: string | null;
  enabled: boolean;
};

function normalizeCountry(value: string): Country | null {
  if (value === "Morocco" || value === "France" || value === "Mauritania")
    return value;
  return null;
}

function rowToCatalogService(row: ServiceCatalogRow): CatalogService {
  const countries = row.countries?.map(normalizeCountry).filter(Boolean) as
    Country[] | undefined;

  return {
    slug: row.slug,
    title: row.title,
    type: row.service_type,
    category: row.category as ServiceCategory,
    description: row.description,
    image:
      row.image_url ||
      "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&q=80&w=1200",
    priceFrom: row.price_from || "Quote-based",
    delivery: row.delivery || "Custom timeline",
    countries,
    features: row.features?.length
      ? row.features
      : ["Scope review", "Professional execution", "Dashboard tracking"],
    benefits: row.benefits?.length
      ? row.benefits
      : ["Clear requirements", "Tracked delivery", "Support follow-up"],
    process: row.process?.length
      ? row.process
      : ["Brief", "Review", "Execution", "Delivery"],
    faqs: row.faqs?.length
      ? row.faqs
      : [
          {
            q: "Can I customize this service?",
            a: "Yes. Submit your brief and the Comipro team will confirm the best scope.",
          },
        ],
    popular: Boolean(row.featured),
    externalUrl: row.external_url || undefined,
  };
}

export async function getPublicServices() {
  const supabase = await createClient();

  try {
    const { data, error } = await supabase
      .from("service_catalog")
      .select(
        "slug, title, service_type, category, description, image_url, price_from, delivery, countries, features, benefits, process, faqs, featured, external_url, enabled",
      )
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false })
      .returns<ServiceCatalogRow[]>();

    const { data: disabled } = await supabase.rpc("disabled_service_slugs");
    const disabledSlugs = new Set<string>(
      Array.isArray(disabled) ? disabled : [],
    );
    if (error || !data?.length) {
      return catalogServices.filter(
        (service) => !disabledSlugs.has(service.slug),
      );
    }

    const dynamicServices = data
      .filter((row) => row.enabled)
      .map(rowToCatalogService);
    const dynamicSlugs = new Set(data.map((row) => row.slug));
    return [
      ...dynamicServices,
      ...catalogServices.filter(
        (service) =>
          !dynamicSlugs.has(service.slug) && !disabledSlugs.has(service.slug),
      ),
    ];
  } catch {
    return catalogServices;
  }
}

export async function getPublicServiceBySlug(slug: string) {
  const supabase = await createClient();
  const { data: disabled } = await supabase.rpc("disabled_service_slugs");
  if (Array.isArray(disabled) && disabled.includes(slug)) return null;
  const { data, error } = await supabase
    .from("service_catalog")
    .select("*")
    .eq("slug", slug)
    .maybeSingle<ServiceCatalogRow>();
  if (!error && data) return data.enabled ? rowToCatalogService(data) : null;
  return catalogServices.find((service) => service.slug === slug) ?? null;
}
