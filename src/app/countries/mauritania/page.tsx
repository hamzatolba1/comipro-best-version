import { SimpleMarketingPage } from "@/components/content/simple-marketing-page";

export const metadata = { title: "Mauritania Services", description: "Online and offline Comipro service availability in Mauritania." };

export default function MauritaniaPage() {
  return <SimpleMarketingPage eyebrow="Mauritania" title="Comipro services available for Mauritania workflows." description="Mauritania is supported in the initial country workflow for online services and eligible offline requests." items={[{ title: "Country-specific review", body: "Offline work is reviewed by location, timing, resource availability, and service category." }, { title: "Commerce and logistics", body: "Import/export, sourcing, commerce, and transport requests can be routed through the country workflow." }, { title: "Tracking", body: "Every accepted request can be tracked through order references, dashboard status, and support messages." }]} />;
}
