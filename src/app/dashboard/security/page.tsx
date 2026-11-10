"use client";

import { SimpleDashboardPage } from "@/components/dashboard/simple-dashboard-page";
import { useLanguage } from "@/i18n/language-context";
import { dashboardPageText } from "@/i18n/dashboard-pages";
import { Lock } from "lucide-react";

export default function SecurityPage() {
    const { language } = useLanguage();
    const t = dashboardPageText[language].serviceManagement.security;
    return (
        <SimpleDashboardPage
            eyebrow={t.eyebrow}
            title={t.title}
            description={t.description}
            icon={<Lock className="h-7 w-7" />}
            actions={[{ label: t.editProfile, href: "/dashboard/profile", primary: true }, { label: t.resetPassword, href: "/forgot-password" }]}
        />
    );
}
