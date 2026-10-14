import { SimpleMarketingPage } from "@/components/content/simple-marketing-page";

export const metadata = { title: "Company Solutions", description: "Comipro services for companies managing digital and field service operations." };

export default function CompanySolutionsPage() {
  return <SimpleMarketingPage eyebrow="Companies" title="Coordinate service requests from one operational portal." description="Use Comipro for service discovery, order tracking, support conversations, and admin-managed workflows." items={[{ title: "Centralized requests", body: "Every service request is tied to a status, timeline, payment state, and support channel." }, { title: "Business services", body: "Consulting, market research, CRM setup, support systems, and automation." }, { title: "Country workflows", body: "Offline services can be limited by country, city, schedule, and operational capacity." }]} />;
}
