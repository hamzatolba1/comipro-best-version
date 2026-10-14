import { SimpleMarketingPage } from "@/components/content/simple-marketing-page";

export const metadata = { title: "Individual Solutions", description: "Comipro services for individuals requesting digital, rental, and local field services." };

export default function IndividualSolutionsPage() {
  return <SimpleMarketingPage eyebrow="Individuals" title="Find services, submit a brief, and track the result." description="Individuals can browse services publicly and create an account only when they are ready to submit or manage an order." items={[{ title: "Browse first", body: "Compare online and offline services without login." }, { title: "Clear requests", body: "Submit country, city, requirements, files, and preferred payment method." }, { title: "Track safely", body: "Use the order reference and email for public status, then login for full details." }]} />;
}
