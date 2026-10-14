import { LegalPage, legalReviewNotice } from "@/components/legal/legal-page";

export const metadata = {
  title: "Cookies Policy | Comipro",
  description: "Cookie and local storage information for Comipro authentication, preferences, and platform operation.",
};

export default function CookiesPage() {
  return (
    <LegalPage
      title="Cookies Policy"
      description="How Comipro uses essential cookies and browser storage for authentication, language, theme, and platform security."
      sections={[
        { title: "Legal review", body: legalReviewNotice },
        { title: "Essential cookies", body: "Comipro uses essential cookies and storage for Supabase authentication sessions, security, language preference, and theme preference." },
        { title: "Analytics cookies", body: "Analytics should only be enabled when configured with privacy-conscious settings and disclosed here. Do not claim analytics are active until implemented." },
        { title: "Managing cookies", body: "Users can manage cookies in their browser settings. Blocking essential cookies may prevent login, dashboard access, or order management." },
      ]}
    />
  );
}
