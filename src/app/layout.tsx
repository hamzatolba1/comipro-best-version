import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Inter, Cairo } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { LanguageProvider } from "@/i18n/language-context";
import { AuthProvider } from "@/components/auth-provider";
import { Toaster } from "sonner";
import { Header } from "@/components/layout/header";
import { DEFAULT_LANGUAGE, LANGUAGE_COOKIE, languageDirection, languageFromCookie } from "@/i18n/locale";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const cairo = Cairo({ variable: "--font-cairo", subsets: ["arabic"], display: "swap" });

const metadataCopy = {
  fr: {
    title: "Comipro | Plateforme de services intégrés",
    description: "Comipro met en relation les entreprises et les particuliers avec des services numériques et de terrain, réunis dans un espace sécurisé pour les commandes, le suivi et l’assistance.",
    openGraph: "Découvrez des services numériques dans le monde entier, demandez des services de terrain par pays et suivez vos commandes depuis un espace sécurisé.",
  },
  en: {
    title: "Comipro | Integrated Services Platform",
    description: "Comipro connects companies and individuals with reliable digital and field services through one centralized ordering, tracking, messaging, and support experience.",
    openGraph: "Browse online services globally, request country-specific field services, and track every order from one secure portal.",
  },
  ar: {
    title: "Comipro | منصة الخدمات المتكاملة",
    description: "تربط Comipro الشركات والأفراد بخدمات رقمية وميدانية موثوقة عبر منصة موحدة للطلبات والمتابعة والمراسلات والدعم.",
    openGraph: "استكشف الخدمات الرقمية عالميًا، واطلب الخدمات الميدانية حسب البلد، وتابع طلباتك عبر بوابة آمنة.",
  },
} as const;

export async function generateMetadata(): Promise<Metadata> {
  const language = languageFromCookie((await cookies()).get(LANGUAGE_COOKIE)?.value);
  const copy = metadataCopy[language];
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://comipro.ma"),
    title: { default: copy.title, template: "%s | Comipro" },
    description: copy.description,
    icons: { icon: "/brand/comipro-official.png", apple: "/brand/comipro-official.png" },
    openGraph: {
      title: copy.title,
      description: copy.openGraph,
      url: "/",
      siteName: "Comipro",
      type: "website",
      images: [{ url: "/brand/comipro-official.png", width: 500, height: 500, alt: "COMIPRO" }],
    },
    robots: { index: true, follow: true },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const initialLanguage = languageFromCookie((await cookies()).get(LANGUAGE_COOKIE)?.value) ?? DEFAULT_LANGUAGE;
  return (
    <html lang={initialLanguage} dir={languageDirection(initialLanguage)} suppressHydrationWarning>
      <body
        className={`${inter.variable} ${cairo.variable} antialiased selection:bg-corporate-green selection:text-white`}
        suppressHydrationWarning
      >
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <AuthProvider>
            <LanguageProvider initialLanguage={initialLanguage}>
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
