import { LegalPage, legalReviewNotice } from "@/components/legal/legal-page";

export const metadata = {
  title: "Legal Notice | Comipro",
  description: "Legal notice and company information template for Comipro.",
};

export default function LegalNoticePage() {
  return (
    <LegalPage
      title="Legal Notice"
      description="Editable company and publisher information for the Comipro platform."
      sections={[
        { title: "Legal review", body: legalReviewNotice },
        { title: "Publisher", body: "Comipro platform information, legal entity, registration details, official address, and responsible publisher should be entered after legal confirmation." },
        { title: "Hosting", body: "The current production deployment is hosted on Vercel. Official domain and hosting disclosures should be updated before public launch on comipro.ma." },
        { title: "Contact", body: "Use the contact page or support center for operational inquiries. Do not publish personal staff contact details unless explicitly approved." },
      ]}
    />
  );
}
