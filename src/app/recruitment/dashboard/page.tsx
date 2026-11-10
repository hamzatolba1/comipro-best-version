import { getCurrentUserWithProfile } from "@/lib/auth/server";
import { redirect } from "next/navigation";
import { MemberDashboard } from "@/components/recruitment/dashboard";
import type { Member } from "@/lib/recruitment/domain";
export default async function DashboardPage() {
  const { user, profile, supabase } = await getCurrentUserWithProfile();
  if (!user) redirect("/recruitment/login");
  const { data: member, error } = await supabase
    .from("recruitment_members")
    .select("user_id,full_name,username,city,phone,email,membership_number,status,referral_slug,created_at,approved_at,language")
    .eq("user_id", user.id)
    .maybeSingle<Member>();
  return (
    <MemberDashboard
      member={member}
      blocked={!!profile?.blocked}
      configured={!error && !!profile}
    />
  );
}
