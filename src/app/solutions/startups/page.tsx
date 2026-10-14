import { SimpleMarketingPage } from "@/components/content/simple-marketing-page";

export const metadata = { title: "Startup Solutions", description: "Comipro services for startup launch, marketing, development, and operations." };

export default function StartupSolutionsPage() {
  return <SimpleMarketingPage eyebrow="Startups" title="Build the launch stack without scattered vendors." description="Request branding, web, app, marketing, AI, and automation services from one platform." items={[{ title: "Launch identity", body: "Brand, logo, messaging, UI, and content assets." }, { title: "Product foundation", body: "Websites, landing pages, dashboards, integrations, and maintenance." }, { title: "Growth systems", body: "Ads, SEO, email, CRM, and automation workflows." }]} />;
}
