import {
  loadPublicMemberPromotions,
  loadSettings,
} from "@/lib/recruitment/server";
import { VisitorJourney } from "@/components/recruitment/visitor";
export const dynamic = "force-dynamic";
export default async function ReferralPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [{ settings }, promotions] = await Promise.all([
    loadSettings(),
    loadPublicMemberPromotions(slug),
  ]);
  return (
    <VisitorJourney slug={slug} settings={settings} promotions={promotions} />
  );
}
