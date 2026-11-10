import type { NextConfig } from "next";
import path from "path";
import { containsPrivilegedKey } from "./src/lib/auth/public-config";

if (containsPrivilegedKey(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)) {
  throw new Error(
    "A server-only Supabase credential was configured as a public key. Correct NEXT_PUBLIC_SUPABASE_ANON_KEY before building.",
  );
}

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname),
  async headers() {
    const csp = [
      "default-src 'self'",
      "base-uri 'self'",
      "frame-ancestors 'none'",
      "object-src 'none'",
      "form-action 'self'",
      "img-src 'self' data: blob: https://images.unsplash.com https://res.cloudinary.com https://*.supabase.co",
      "font-src 'self' data:",
      "style-src 'self' 'unsafe-inline'",
      `script-src 'self' 'unsafe-inline' https://vercel.live https://www.youtube.com https://s.ytimg.com${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
      "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.stripe.com https://*.ingest.sentry.io",
      "frame-src 'self' https://js.stripe.com https://www.google.com https://maps.google.com https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com",
      "media-src 'self' blob: https://res.cloudinary.com https://*.supabase.co",
      "upgrade-insecure-requests",
    ].join("; ");

    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: csp,
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value:
              "camera=(), microphone=(), geolocation=(self), payment=(self)",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "Cross-Origin-Opener-Policy",
            value: "same-origin",
          },
          {
            key: "Cross-Origin-Resource-Policy",
            value: "same-site",
          },
        ],
      },
      {
        source: "/admin/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
        ],
      },
      {
        source: "/dashboard/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
        ],
      },
      {
        source: "/order-online",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/services/website-creation",
        destination: "/services/website-development",
        permanent: true,
      },
      {
        source: "/services/website-maintenance",
        destination: "/services/maintenance-support",
        permanent: true,
      },
      {
        source: "/services/media-management",
        destination: "/services/social-media-management",
        permanent: true,
      },
      {
        source: "/services/media-marketing",
        destination: "/services/social-media-management",
        permanent: true,
      },
      {
        source: "/services/web-app-development",
        destination: "/services/website-development",
        permanent: true,
      },
      {
        source: "/services/rental",
        destination: "/services/rental-services",
        permanent: true,
      },
      {
        source: "/services/rentals",
        destination: "/services/rental-services",
        permanent: true,
      },
    ];
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.supabase.co" },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
};

export default nextConfig;
