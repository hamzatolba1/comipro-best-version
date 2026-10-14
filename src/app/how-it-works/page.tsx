import { SimpleMarketingPage } from "@/components/content/simple-marketing-page";

export const metadata = { title: "How It Works", description: "How Comipro service ordering, review, payment, tracking, and support work." };

export default function HowItWorksPage() {
  return <SimpleMarketingPage eyebrow="How it works" title="From service discovery to tracked delivery." description="Comipro keeps public browsing open, then secures order submission, payment review, messaging, and delivery tracking inside the client portal." items={[{ title: "1. Choose a service", body: "Browse online services globally or filter offline services by country availability." }, { title: "2. Submit a brief", body: "Describe the work, location, timeline, files, and preferred payment method." }, { title: "3. Track execution", body: "Follow status changes, messages, payment review, and delivery from your dashboard." }]} />;
}
