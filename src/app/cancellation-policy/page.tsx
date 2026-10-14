import { LegalPage, legalReviewNotice } from "@/components/legal/legal-page";

export const metadata = {
  title: "Cancellation Policy | Comipro",
  description: "Cancellation handling for Comipro online and offline service requests.",
};

export default function CancellationPolicyPage() {
  return (
    <LegalPage
      title="Cancellation Policy"
      description="How cancellation requests are reviewed across submitted, quoted, scheduled, and in-progress service orders."
      sections={[
        { title: "Legal review", body: legalReviewNotice },
        { title: "Before acceptance", body: "Clients can request cancellation before an order is accepted or scheduled. The request will be recorded in the order timeline." },
        { title: "After work begins", body: "Once work has started, cancellation depends on completed work, committed resources, supplier costs, and the accepted quote terms." },
        { title: "Offline scheduling", body: "Offline services may require additional cancellation rules for site visits, material purchases, or local provider commitments." },
      ]}
    />
  );
}
