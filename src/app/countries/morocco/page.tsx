import { SimpleMarketingPage } from "@/components/content/simple-marketing-page";

export const metadata = { title: "Morocco Services", description: "Online and offline Comipro service availability in Morocco." };

export default function MoroccoPage() {
  return <SimpleMarketingPage eyebrow="Morocco" title="Digital and field services available in Morocco." description="Morocco is supported for online services, offline coordination, commerce services, field support, and rental redirection." items={[{ title: "Online services", body: "Marketing, design, development, AI, and business services can be requested globally." }, { title: "Offline services", body: "Security, maintenance, installation, construction, printing, transport, and local support can be reviewed by city and scope." }, { title: "Payments", body: "Cash and bank transfer workflows are supported when configured for the selected service." }]} />;
}
