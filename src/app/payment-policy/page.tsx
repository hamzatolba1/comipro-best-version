import { LegalPage, legalReviewNotice } from "@/components/legal/legal-page";

export const metadata = {
  title: "Payment Policy | Comipro",
  description: "Payment policy for cash, bank transfer, proof upload, and verification workflows on Comipro.",
};

export default function PaymentPolicyPage() {
  return (
    <LegalPage
      title="Payment Policy"
      description="How Comipro handles payment method selection, bank-transfer proof, review, and payment status updates."
      sections={[
        { title: "Legal review", body: legalReviewNotice },
        { title: "Quote-based payment", body: "For quote-based services, payment is requested only after Comipro reviews the request and the client accepts the proposed scope or payment instruction." },
        { title: "Bank transfer", body: "Clients may upload proof of transfer where enabled. Proof is reviewed by authorized staff before payment is marked approved." },
        { title: "Cash payment", body: "Cash payment availability depends on country, service type, operational feasibility, and admin configuration." },
        { title: "Future gateways", body: "The platform is prepared for future online gateways, but no online card gateway should be presented as active until fully configured and tested." },
      ]}
    />
  );
}
