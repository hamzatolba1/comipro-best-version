import { SimpleMarketingPage } from "@/components/content/simple-marketing-page";

export const metadata = { title: "France Services", description: "Online and offline Comipro service availability in France." };

export default function FrancePage() {
  return <SimpleMarketingPage eyebrow="France" title="Country-aware service requests for France." description="France is supported for eligible offline services and all global online services." items={[{ title: "Service review", body: "Offline requests are checked by service type, city, schedule, and operational feasibility." }, { title: "Digital services", body: "Online services can be requested without country restrictions unless a service is configured otherwise." }, { title: "Support", body: "Clients manage updates, messages, and payment status from the dashboard." }]} />;
}
