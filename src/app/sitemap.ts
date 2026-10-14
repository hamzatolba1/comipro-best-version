import type { MetadataRoute } from "next";
import { getPublicServices } from "@/lib/services/dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const catalogServices = await getPublicServices();
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ??
    "https://comipro-best-version.vercel.app";
  const now = new Date();
  const staticRoutes = [
    "",
    "/services",
    "/recrutement",
    "/recrutement/confidentialite",
    "/solutions",
    "/solutions/startups",
    "/solutions/companies",
    "/solutions/individuals",
    "/countries",
    "/countries/morocco",
    "/countries/france",
    "/countries/mauritania",
    "/about",
    "/how-it-works",
    "/contact",
    "/support",
    "/faq",
    "/track-order",
    "/login",
    "/signup",
    "/forgot-password",
    "/privacy",
    "/terms",
    "/cookies",
    "/refund-policy",
    "/payment-policy",
    "/cancellation-policy",
    "/legal-notice",
  ];

  return [
    ...staticRoutes.map((route) => ({
      url: `${siteUrl}${route}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: route === "" ? 1 : 0.7,
    })),
    ...catalogServices
      .filter((service) => !service.externalUrl)
      .map((service) => ({
        url: `${siteUrl}/services/${service.slug}`,
        lastModified: now,
        changeFrequency: "weekly" as const,
        priority: service.popular ? 0.9 : 0.75,
      })),
  ];
}
