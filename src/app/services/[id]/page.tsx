import { catalogServices } from "@/lib/services/catalog";
import {
  getPublicServiceBySlug,
  getPublicServices,
} from "@/lib/services/dynamic";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  Clock,
  Globe2,
  ShieldCheck,
  Star,
} from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import { LANGUAGE_COOKIE, languageFromCookie } from "@/i18n/locale";
import { publicText } from "@/i18n/public";
import { marketplaceText } from "@/i18n/marketplace";

export async function generateStaticParams() {
  return catalogServices
    .filter((service) => !service.externalUrl)
    .map((service) => ({ id: service.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const service = await getPublicServiceBySlug(id);

  if (!service) {
    return { title: "Service | Comipro" };
  }

  return {
    title: `${service.title} | Comipro Services`,
    description: service.description,
  };
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const cookieStore = await cookies();
  const language = languageFromCookie(cookieStore.get(LANGUAGE_COOKIE)?.value);
  const t = publicText[language].serviceDetail;
  const market = marketplaceText[language];
  const service = await getPublicServiceBySlug(id);

  if (!service) notFound();
  if (service.externalUrl) redirect(service.externalUrl);

  const related = (await getPublicServices())
    .filter(
      (candidate) =>
        candidate.slug !== service.slug &&
        candidate.category === service.category &&
        !candidate.externalUrl,
    )
    .slice(0, 3);

  return (
    <main className="min-h-screen bg-background pt-24 pb-24">
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-corporate-green/20 bg-corporate-green/10 px-4 py-2 text-xs font-black uppercase tracking-wider text-corporate-green">
              <Star className="h-4 w-4 fill-corporate-green" />
              {market.categories[service.category] ?? service.category}
            </div>
            <h1 className="max-w-4xl text-4xl font-black tracking-tight sm:text-5xl lg:text-6xl">
              {service.title}
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">
              {service.description}
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href={`/services/${service.slug}/order`}
                className="inline-flex items-center gap-2 rounded-full bg-corporate-green px-6 py-3 text-sm font-black text-white shadow-lg transition hover:bg-corporate-green-hover"
              >
                {t.order}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/support"
                className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-6 py-3 text-sm font-black text-foreground transition hover:bg-muted"
              >
                {t.support}
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                [t.type, service.type === "offline" ? t.offline : t.online],
                [t.pricing, service.priceFrom],
                [t.delivery, service.delivery],
                [t.countries, service.countries?.map((country) => market.countryNames[country]).join(", ") ?? t.global],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-2xl border border-border/60 bg-white p-4 shadow-sm dark:bg-[#1D2027]"
                >
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    {label}
                  </p>
                  <p className="mt-1 text-sm font-black">{value}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="relative overflow-hidden rounded-[2rem] border border-border/60 bg-white shadow-2xl dark:bg-[#1D2027]">
            <img
              src={service.image}
              alt={service.title}
              className="h-[420px] w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold backdrop-blur">
                <ShieldCheck className="h-4 w-4" />
                {t.verified}
              </div>
              <h2 className="mt-3 text-2xl font-black">
                {t.guided}
              </h2>
            </div>
          </div>
        </div>

        <div className="mt-16 grid gap-6 lg:grid-cols-3">
          <div className="rounded-3xl border border-border/60 bg-white p-6 shadow-sm dark:bg-[#1D2027]">
            <h2 className="text-xl font-black">{t.included}</h2>
            <div className="mt-5 space-y-3">
              {service.features.map((feature) => (
                <div
                  key={feature}
                  className="flex items-start gap-3 rounded-2xl bg-muted/60 p-3"
                >
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-corporate-green" />
                  <span className="text-sm font-semibold">{feature}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-border/60 bg-white p-6 shadow-sm dark:bg-[#1D2027]">
            <h2 className="text-xl font-black">{t.benefits}</h2>
            <div className="mt-5 space-y-3">
              {service.benefits.map((benefit) => (
                <div key={benefit} className="flex items-start gap-3">
                  <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-corporate-green" />
                  <span className="text-sm leading-relaxed text-muted-foreground">
                    {benefit}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-border/60 bg-white p-6 shadow-sm dark:bg-[#1D2027]">
            <h2 className="text-xl font-black">{t.process}</h2>
            <div className="mt-5 space-y-4">
              {service.process.map((step, index) => (
                <div key={step} className="flex gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-corporate-green text-xs font-black text-white">
                    {index + 1}
                  </div>
                  <div>
                    <p className="font-bold">{step}</p>
                    <p className="text-xs text-muted-foreground">
                      {t.tracked}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-16 grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="rounded-[2rem] border border-border/60 bg-[#101318] p-8 text-white shadow-xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-emerald-200">
              <Clock className="h-4 w-4" />
              {t.orderTracking}
            </div>
            <h2 className="text-3xl font-black">
              {t.trackingTitle}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-white/65">
              {t.trackingDescription}
            </p>
            <Link
              href={`/services/${service.slug}/order`}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-black text-black"
            >
              {t.continue}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="rounded-[2rem] border border-border/60 bg-white p-8 shadow-sm dark:bg-[#1D2027]">
            <h2 className="text-2xl font-black">{t.faq}</h2>
            <div className="mt-5 space-y-4">
              {service.faqs.map((faq) => (
                <details
                  key={faq.q}
                  className="group rounded-2xl border border-border/60 p-4"
                >
                  <summary className="cursor-pointer font-bold">
                    {faq.q}
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {faq.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </div>

        {service.type === "offline" && (
          <div className="mt-10 rounded-3xl border border-corporate-green/20 bg-corporate-green/10 p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2 text-sm font-black text-corporate-green">
                  <Globe2 className="h-4 w-4" />
                  {t.countryAvailability}
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t.availableIn}{" "}
                  {service.countries?.map((country) => market.countryNames[country]).join(", ")}.
                </p>
              </div>
              <Link
                href="/countries"
                className="rounded-full bg-corporate-green px-5 py-3 text-sm font-black text-white"
              >
                {t.viewCountries}
              </Link>
            </div>
          </div>
        )}

        <div className="mt-16">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="text-sm font-bold uppercase tracking-wider text-corporate-green">
                {t.related}
              </p>
              <h2 className="mt-1 text-3xl font-black">
                {t.similar}
              </h2>
            </div>
            <Link
              href="/services"
              className="hidden text-sm font-bold text-corporate-green hover:underline sm:inline"
            >
              {t.viewAll}
            </Link>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {related.map((item) => (
              <Link
                key={item.slug}
                href={`/services/${item.slug}`}
                className="overflow-hidden rounded-3xl border border-border/60 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl dark:bg-[#1D2027]"
              >
                <img
                  src={item.image}
                  alt={item.title}
                  className="h-40 w-full object-cover"
                />
                <div className="p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-corporate-green">
                    {market.categories[item.category] ?? item.category}
                  </p>
                  <h3 className="mt-2 text-lg font-black">{item.title}</h3>
                  <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
