import { loadSettings } from "@/lib/recruitment/server";
import { VisitorJourney } from "@/components/recruitment/visitor";
export default async function ReferralPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { settings } = await loadSettings();
  return <VisitorJourney slug={slug} settings={settings} />;
}
