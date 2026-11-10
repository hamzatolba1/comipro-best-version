"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, ShieldCheck } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { useLanguage } from "@/i18n/language-context";
import { workflowNames } from "@/lib/recruitment/membership";

const labels = {
  en: { admin: "Admin panel", client: "Client dashboard", recruitment: "Recruitment" },
  fr: { admin: "Administration", client: "Espace client", recruitment: "Recrutement" },
  ar: { admin: "لوحة الإدارة", client: "لوحة العميل", recruitment: "التوظيف" },
};

export function WorkspaceSwitch({ className, compactOnMobile = false }: { className?: string; compactOnMobile?: boolean }) {
  const { isAdmin, canRecruitment, canMembership, permissions } = useAuth();
  const { language } = useLanguage();
  const inAdmin = usePathname().startsWith("/admin");
  const membershipOnly = canMembership && !permissions.includes("recruitment.read");
  if (!canRecruitment) return null;
  const Icon = inAdmin ? LayoutDashboard : ShieldCheck;
  return (
    <Link
      href={inAdmin ? "/dashboard" : isAdmin ? "/admin" : membershipOnly ? "/admin/recruitment?tab=members" : "/admin/recruitment"}
      className={className}
      aria-label={labels[language][inAdmin ? "client" : isAdmin ? "admin" : "recruitment"]}
      data-testid="workspace-switch"
    >
      <Icon size={18} aria-hidden="true" />
      <span className={compactOnMobile ? "sr-only sm:not-sr-only" : undefined}>
        {!inAdmin && membershipOnly && !isAdmin ? workflowNames[language].members : labels[language][inAdmin ? "client" : isAdmin ? "admin" : "recruitment"]}
      </span>
    </Link>
  );
}
