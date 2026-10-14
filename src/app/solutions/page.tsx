import { SimpleMarketingPage } from "@/components/content/simple-marketing-page";

export const metadata = {
  title: "Solutions",
  description: "Comipro solutions for startups, companies, individuals, and enterprise service operations.",
};

export default function SolutionsPage() {
  return (
    <SimpleMarketingPage
      eyebrow="Solutions"
      title="Service workflows for different customer needs."
      description="Comipro organizes digital, field, commerce, and business services around the way clients actually request, approve, pay for, and track work."
      items={[
        { title: "Startups", body: "Launch support for branding, websites, automation, marketing, dashboards, and first operational systems." },
        { title: "Companies", body: "Centralized ordering, status tracking, support, team coordination, and repeatable service operations." },
        { title: "Individuals", body: "Simple access to trusted online services and country-based field services with clear request tracking." },
      ]}
    />
  );
}
