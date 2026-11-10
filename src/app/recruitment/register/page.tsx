import { loadOwnMembership } from "@/lib/recruitment/membership-server";
import { MemberAuth } from "@/components/recruitment/member-auth";
export default async function RegisterPage() {
  const snapshot = await loadOwnMembership();
  return <MemberAuth register existingEmail={snapshot.email ?? undefined} initialMembership={snapshot} />;
}
