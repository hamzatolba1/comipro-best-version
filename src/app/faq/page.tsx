import { SimpleMarketingPage } from "@/components/content/simple-marketing-page";

export const metadata = { title: "FAQ", description: "Frequently asked questions about Comipro services, orders, payments, and support." };

export default function FaqPage() {
  return (
    <SimpleMarketingPage
      eyebrow="FAQ"
      title="Common questions about Comipro."
      description="These answers describe the current platform behavior without unsupported guarantees."
      items={[
        { title: "Can I browse services without an account?", body: "Yes. Login is required only when submitting or managing an order." },
        { title: "Are online services global?", body: "Yes, online services are available globally unless a specific service is restricted." },
        { title: "How do offline services work?", body: "Select a supported country first. Morocco, France, and Mauritania are supported in the initial workflow." },
        { title: "Is payment online?", body: "Current payment methods are cash and bank transfer. Future payment gateways require separate configuration." },
        { title: "How do I track an order?", body: "Use your order reference and email on the Track Order page for a minimal public status, or login for full details." },
        { title: "Can rental services be ordered here?", body: "Rental Services redirects to Rentiliya for the dedicated rental experience." },
      ]}
    />
  );
}
