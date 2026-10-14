import { LegalPage, legalReviewNotice } from "@/components/legal/legal-page";

export const metadata = {
  title: "Terms of Service | Comipro",
  description: "Terms for using the Comipro services platform, client portal, ordering, messaging, and support tools.",
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      description="Operational terms for browsing services, creating accounts, submitting briefs, managing orders, and communicating with Comipro."
      sections={[
        { title: "Legal review", body: legalReviewNotice },
        { title: "Platform use", body: "Users must provide accurate information, keep account credentials secure, and use Comipro only for lawful service requests and professional communication." },
        { title: "Orders and quotes", body: "Most services are quote-based. Submitting a brief creates a request for review and does not guarantee acceptance, delivery time, or fixed pricing until confirmed by Comipro." },
        { title: "Client responsibilities", body: "Clients are responsible for providing complete requirements, timely approvals, lawful files, and payment proof where bank transfer is selected." },
        { title: "Service limitations", body: "Offline service availability depends on country, city, supplier capacity, scheduling, and local feasibility." },
      ]}
    />
  );
}
