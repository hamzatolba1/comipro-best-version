"use client";

import {
  type CatalogService,
  type Country,
  supportedCountries,
} from "@/lib/services/catalog";
import {
  ArrowRight,
  BadgeCheck,
  Bot,
  BriefcaseBusiness,
  Building2,
  Camera,
  Code2,
  Megaphone,
  Package,
  Palette,
  Search,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";
import Link from "next/link";
import React, { useMemo, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { useLanguage } from "@/i18n/language-context";
import { marketplaceText } from "@/i18n/marketplace";
import { SaveServiceButton } from "./save-button";

type MarketplaceProps = {
  initialType?: "all" | "online" | "offline";
  compactHero?: boolean;
  services: CatalogService[];
};

function categoryIcon(category: string) {
  const className = "h-5 w-5";
  if (category.includes("Marketing"))
    return <Megaphone className={className} />;
  if (category.includes("Design")) return <Palette className={className} />;
  if (category.includes("Development") || category.includes("IT"))
    return <Code2 className={className} />;
  if (category.includes("Business") || category.includes("Import"))
    return <BriefcaseBusiness className={className} />;
  if (category.includes("AI")) return <Bot className={className} />;
  if (category.includes("Security"))
    return <ShieldCheck className={className} />;
  if (
    category.includes("Construction") ||
    category.includes("Maintenance") ||
    category.includes("Interior")
  )
    return <Building2 className={className} />;
  if (category.includes("Education"))
    return <Building2 className={className} />;
  if (category.includes("Printing")) return <Camera className={className} />;
  if (category.includes("Transport")) return <Truck className={className} />;
  return <Package className={className} />;
}

function serviceHref(service: CatalogService) {
  return service.externalUrl ?? `/services/${service.slug}`;
}

export function ServiceMarketplace({
  initialType = "all",
  compactHero = false,
  services: activeServices,
}: MarketplaceProps) {
  const [type, setType] = useState<"all" | "online" | "offline">(initialType);
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState<Country | "All">("All");
  const [category, setCategory] = useState("All");
  const { user } = useAuth();
  const { language } = useLanguage();
  const t = marketplaceText[language];
  const typeFilters = [
    { key: "all", label: t.allServices },
    { key: "online", label: t.onlineServices },
    { key: "offline", label: t.offlineServices },
  ] as const;
  const [saved, setSaved] = useState<string[]>([]);
  React.useEffect(() => {
    let active = true;
    if (user)
      fetch("/api/saved-services")
        .then((response) => response.json())
        .then((data) => {
          if (active) setSaved(data.slugs ?? []);
        })
        .catch(() => {});
    return () => {
      active = false;
    };
  }, [user]);

  const categories = useMemo(() => {
    const available = activeServices
      .filter((service) => type === "all" || service.type === type)
      .map((service) => service.category);
    return ["All", ...Array.from(new Set(available))];
  }, [activeServices, type]);

  const services = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return activeServices.filter((service) => {
      const matchesType = type === "all" || service.type === type;
      const matchesQuery =
        !normalizedQuery ||
        `${service.title} ${service.category} ${service.description}`
          .toLowerCase()
          .includes(normalizedQuery);
      const matchesCategory =
        category === "All" || service.category === category;
      const matchesCountry =
        type !== "offline" ||
        country === "All" ||
        service.countries?.includes(country);
      return matchesType && matchesQuery && matchesCategory && matchesCountry;
    });
  }, [activeServices, type, query, category, country]);

  return (
    <main lang={language} dir={language === "ar" ? "rtl" : "ltr"} className="min-h-screen bg-background pt-24 pb-24">
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div
          className={`relative overflow-hidden rounded-[2rem] border border-border/50 bg-[#101318] p-6 text-white shadow-2xl sm:p-10 ${compactHero ? "mb-10" : "mb-14"}`}
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(31,138,75,0.45),transparent_36%),radial-gradient(circle_at_bottom_right,rgba(20,184,166,0.24),transparent_34%)]" />
          <div className="relative z-10 grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
            <div>
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-emerald-200">
                <Sparkles className="h-4 w-4" />
                {t.badge}
              </div>
              <h1 className="max-w-3xl text-4xl font-black tracking-tight sm:text-5xl lg:text-6xl">
                {t.title}
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/70 sm:text-lg">
                {t.description}
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3 rounded-3xl border border-white/10 bg-white/10 p-4 backdrop-blur-xl">
              {[
                [`${activeServices.length}+`, t.services],
                ["3", t.countries],
                ["24/7", t.support],
              ].map(([value, label]) => (
                <div
                  key={label}
                  className="rounded-2xl bg-black/20 p-4 text-center"
                >
                  <div className="text-2xl font-black text-emerald-300">
                    {value}
                  </div>
                  <div className="mt-1 text-xs font-semibold text-white/60">
                    {label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div data-testid="service-filters" className="relative mb-8 rounded-lg border border-border/60 bg-background p-3 shadow-sm">
          <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(180px,1fr)_auto_minmax(120px,180px)_auto] lg:items-center">
            <div className="relative">
              <Search className="absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                aria-label={t.search}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t.searchPlaceholder}
                className="h-12 w-full rounded-2xl border border-border bg-background ps-11 pe-4 text-start text-sm font-medium outline-none transition focus:ring-2 focus:ring-corporate-green"
              />
            </div>
            <div role="group" aria-label={t.serviceType} className="flex min-w-0 max-w-full gap-2 overflow-x-auto overscroll-x-contain pb-1 [touch-action:pan-x_pan-y]">
              {typeFilters.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={type === item.key}
                  onClick={() => {
                    setType(item.key);
                    setCategory("All");
                    setCountry("All");
                  }}
                  className={`h-12 whitespace-nowrap rounded-2xl px-4 text-sm font-bold transition ${
                    type === item.key
                      ? "bg-corporate-green text-white shadow-sm"
                      : "border border-border bg-background text-foreground/70 hover:bg-muted"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <select
              aria-label={t.category}
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="h-12 min-w-0 w-full rounded-lg border border-border bg-background px-4 text-sm font-bold outline-none focus:ring-2 focus:ring-corporate-green"
            >
              {categories.map((item) => (
                <option key={item} value={item}>{item === "All" ? t.all : t.categories[item as keyof typeof t.categories] ?? item}</option>
              ))}
            </select>
            {type === "offline" ? (
              <select
                value={country}
                onChange={(event) =>
                  setCountry(event.target.value as Country | "All")
                }
                className="h-12 rounded-2xl border border-border bg-background px-4 text-sm font-bold outline-none focus:ring-2 focus:ring-corporate-green"
                aria-label={t.country}
              >
                <option value="All">{t.all}</option>
                {supportedCountries.map((item) => (
                  <option key={item} value={item}>{t.countryNames[item]}</option>
                ))}
              </select>
            ) : (
              <div className="hidden h-12 items-center rounded-2xl border border-border bg-muted/50 px-4 text-sm font-bold text-muted-foreground lg:flex">
                {t.onlineGlobal}
              </div>
            )}
          </div>
          {type === "offline" && (
            <p className="mt-3 px-2 text-xs font-semibold text-muted-foreground">
              {t.offlineCoverage}
            </p>
          )}
        </div>

        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-corporate-green">
              {t.available(services.length)}
            </p>
            <h2 className="mt-1 text-2xl font-black tracking-tight">
              {t.choose}
            </h2>
          </div>
          <Link
            href="/dashboard/orders"
            className="hidden rounded-full border border-border px-4 py-2 text-sm font-bold text-foreground/70 transition hover:bg-muted sm:inline-flex"
          >
            {t.trackOrders}
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {services.map((service) => {
            const external = Boolean(service.externalUrl);
            return (
              <article
                key={service.slug}
                className="group overflow-hidden rounded-md border border-border/60 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:bg-[#1D2027]"
              >
                <Link
                  key={service.slug}
                  href={serviceHref(service)}
                  target={external ? "_blank" : undefined}
                  rel={external ? "noreferrer" : undefined}
                  className="block"
                >
                  <div className="relative h-48 overflow-hidden bg-muted">
                    <img
                      src={service.image}
                      alt={service.title}
                      className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                    <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full bg-black/55 px-3 py-1.5 text-xs font-bold text-white backdrop-blur">
                      {categoryIcon(service.category)}
                      {service.type === "offline"
                        ? t.offlineServices
                        : service.type === "rental"
                          ? t.rental
                          : t.onlineServices}
                    </div>
                    {service.popular && (
                      <div className="absolute right-4 top-4 rounded-full bg-corporate-green px-3 py-1.5 text-xs font-bold text-white">
                        {t.popular}
                      </div>
                    )}
                    <div className="absolute bottom-4 inset-x-4">
                      <p className="text-xs font-bold uppercase tracking-wider text-emerald-200">
                        {service.category}
                      </p>
                      <h3 className="mt-1 line-clamp-2 text-2xl font-black text-white">
                        {service.title}
                      </h3>
                    </div>
                  </div>
                  <div className="p-5">
                    <p className="line-clamp-3 min-h-[4.5rem] text-sm leading-relaxed text-muted-foreground">
                      {service.description}
                    </p>
                    <div className="mt-5 flex flex-wrap gap-2">
                      {service.features.slice(0, 3).map((feature) => (
                        <span
                          key={feature}
                          className="inline-flex items-center gap-1 rounded-full bg-corporate-green/10 px-3 py-1 text-xs font-bold text-corporate-green"
                        >
                          <BadgeCheck className="h-3 w-3" />
                          {feature}
                        </span>
                      ))}
                    </div>
                    <div className="mt-6 flex items-center justify-between border-t border-border/50 pt-5">
                      <div>
                        <p className="text-xs text-muted-foreground">{t.starts}</p>
                        <p className="text-sm font-black">
                          {service.priceFrom}
                        </p>
                      </div>
                      <div className="inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-sm font-bold text-background transition group-hover:bg-corporate-green group-hover:text-white">
                        {external ? t.open : t.view}
                        <ArrowRight className={`h-4 w-4 ${language === "ar" ? "rotate-180" : ""}`} />
                      </div>
                    </div>
                  </div>
                </Link>
                <div className="border-t border-border px-3 py-1">
                  <SaveServiceButton
                    slug={service.slug}
                    saved={!!user && saved.includes(service.slug)}
                    onChange={(value) =>
                      setSaved((previous) =>
                        value
                          ? [...previous, service.slug]
                          : previous.filter((slug) => slug !== service.slug),
                      )
                    }
                  />
                </div>
              </article>
            );
          })}
        </div>
        {services.length === 0 && (
          <p className="rounded-xl border border-border p-8 text-center text-muted-foreground" role="status">
            {t.noResults}
          </p>
        )}
      </section>
    </main>
  );
}
