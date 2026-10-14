import { SimpleDashboardPage } from "@/components/dashboard/simple-dashboard-page";
import { Settings } from "lucide-react";

export default function SettingsPage() {
    return (
        <SimpleDashboardPage
            eyebrow="Settings"
            title="Account settings hub"
            description="Manage profile information, billing flow, security, saved services, and support from one dashboard."
            icon={<Settings className="h-7 w-7" />}
            actions={[
                { label: "Profile settings", href: "/dashboard/profile", primary: true },
                { label: "Billing", href: "/dashboard/billing" },
                { label: "Security", href: "/dashboard/security" },
            ]}
        />
    );
}
