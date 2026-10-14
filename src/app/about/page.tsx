import { SimpleMarketingPage } from "@/components/content/simple-marketing-page";

export const metadata = {
  title: "About",
  description: "About Comipro, the integrated services platform for digital, field, commerce, rental, and enterprise solutions.",
};

export default function AboutPage() {
  return (
    <SimpleMarketingPage
      eyebrow="About Comipro"
      title="One platform for digital services, field work, commerce, and business support."
      description="Comipro connects clients with reliable services through structured requests, admin review, payment status, order tracking, and support conversations."
      items={[
        { title: "Platform model", body: "Clients browse services publicly, submit briefs when ready, and manage active requests from the dashboard." },
        { title: "Service coverage", body: "The catalog separates global online services, country-specific offline services, commerce services, rental redirection, and enterprise solutions." },
        { title: "Quality process", body: "Every order can move through review, quote, payment, execution, client review, and completion with a visible timeline." },
      ]}
    />
  );
}
