import { LegalPage, legalReviewNotice } from "@/components/legal/legal-page";

export const metadata = {
  title: "Refund Policy | Comipro",
  description: "Refund review principles for Comipro service orders and payment workflows.",
};

export default function RefundPolicyPage() {
  return (
    <LegalPage
      title="Refund Policy"
      description="Refund handling template for services that may involve custom work, scheduling, supplier coordination, or digital delivery."
      sections={[
        { title: "Legal review", body: legalReviewNotice },
        { title: "Review basis", body: "Refund requests are reviewed based on the accepted quote, work already performed, supplier commitments, delivery status, and applicable consumer rules." },
        { title: "Non-refundable work", body: "Custom work, completed milestones, purchased materials, or third-party costs may be non-refundable when clearly agreed before execution." },
        { title: "How to request", body: "Clients should request a refund from their order page or support ticket so the request is tied to the correct order history." },
      ]}
    />
  );
}
