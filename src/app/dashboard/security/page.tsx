import { SimpleDashboardPage } from "@/components/dashboard/simple-dashboard-page";
import { Lock } from "lucide-react";

export default function SecurityPage() {
    return (
        <SimpleDashboardPage
            eyebrow="Security"
            title="Password and account security"
            description="Change your password from the profile page. Supabase Auth protects login sessions and dashboard access."
            icon={<Lock className="h-7 w-7" />}
            actions={[{ label: "Edit profile", href: "/dashboard/profile", primary: true }, { label: "Reset password", href: "/forgot-password" }]}
        />
    );
}
