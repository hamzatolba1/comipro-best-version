import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://comipro-best-version.vercel.app";

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/dashboard", "/recruitment", "/auth/callback", "/api"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
