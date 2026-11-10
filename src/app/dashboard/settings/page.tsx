"use client";

import { SimpleDashboardPage } from "@/components/dashboard/simple-dashboard-page";
import { useLanguage } from "@/i18n/language-context";
import { dashboardPageText } from "@/i18n/dashboard-pages";
import { Settings } from "lucide-react";

export default function SettingsPage() {
    const { language } = useLanguage();
    const t = dashboardPageText[language].serviceManagement.settings;
    return (
        <SimpleDashboardPage
            eyebrow={t.eyebrow}
            title={t.title}
            description={t.description}
            icon={<Settings className="h-7 w-7" />}
            actions={[
                { label: t.profile, href: "/dashboard/profile", primary: true },
                { label: t.billing, href: "/dashboard/billing" },
                { label: t.security, href: "/dashboard/security" },
            ]}
        />
    );
}
