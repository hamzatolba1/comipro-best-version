import type { Metadata } from "next";
import { Inter, Cairo } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { LanguageProvider } from "@/i18n/language-context";
import { AuthProvider } from "@/components/auth-provider";
import { Toaster } from "sonner";
import { Header } from "@/components/layout/header";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://comipro-best-version.vercel.app"),
  title: {
    default: "Comipro | Integrated Services Platform",
    template: "%s | Comipro",
  },
  description: "Comipro connects companies and individuals with reliable digital and field services through one centralized ordering, payment, tracking, messaging, and support experience.",
  icons: { icon: "/brand/comipro-official.png", apple: "/brand/comipro-official.png" },
  openGraph: {
    title: "Comipro | Integrated Services Platform",
    description: "Browse online services globally, request country-specific offline services, and track every order from one secure portal.",
    url: "/",
    siteName: "Comipro",
    type: "website",
    images: [{ url: "/brand/comipro-official.png", width: 500, height: 500, alt: "COMIPRO" }],
  },
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: "/",
    languages: {
      fr: "/",
      ar: "/?lang=ar",
      en: "/?lang=en",
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${cairo.variable} antialiased selection:bg-corporate-green selection:text-white`}
        suppressHydrationWarning
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <AuthProvider>
            <LanguageProvider>
              <Header />
              {children}
            </LanguageProvider>
          </AuthProvider>
          <Toaster richColors position="top-right" />
        </ThemeProvider>
      </body>
    </html>
  );
}
