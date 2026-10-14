import { getCurrentUserWithProfile } from "@/lib/auth/server";
import { MemberAuth } from "@/components/recruitment/member-auth";
export default async function RegisterPage() {
  const { user } = await getCurrentUserWithProfile();
  return <MemberAuth register existingEmail={user?.email} />;
}
