import { CandidateWorkspace } from "@/components/recruitment/candidate-workspace";
import { requireCapability } from "@/lib/opportunities/server";
import { redirect } from "next/navigation";
export default async function ApplicationsPage() {
  const session = await requireCapability("recruitment.read");
  if (session.error) redirect("/admin/recruitment?tab=members");
  return <CandidateWorkspace />;
}
