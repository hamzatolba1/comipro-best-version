"use client";

import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import {
  Bell,
  ChartNoAxesCombined,
  FileArchive,
  LayoutDashboard,
  LogOut,
  Mail,
  MessageSquare,
  PackageCheck,
  ShieldCheck,
  Menu,
  X,
  Users,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import React from "react";
import { BrandLogo } from "@/components/brand-logo";
import { useLanguage } from "@/i18n/language-context";
import { operationsText } from "@/i18n/operations";
import { adminShellText } from "@/i18n/admin-shell";
import { toast } from "sonner";
import { WorkspaceSwitch } from "@/components/auth/workspace-switch";
import { roleLabels, type UserRole } from "@/lib/auth/roles";
import { useAuth } from "@/components/auth-provider";
import type { Permission } from "@/lib/auth/permissions";

const adminLinks = [
  { href: "/admin", key: "overview", section: "operations", icon: LayoutDashboard },
  { href: "/admin/orders", key: "orders", section: "operations", icon: PackageCheck },
  { href: "/admin/customers", key: "customers", section: "operations", icon: Users },
  { href: "/admin/messages", key: "messages", section: "operations", icon: MessageSquare },
  { href: "/admin/services", key: "services", section: "operations", icon: Wrench },
  { href: "/admin/users", key: "users", section: "accounts", icon: Users },
  { href: "/admin/memberships", key: "memberships", section: "accounts", icon: ShieldCheck },
  { href: "/admin/recruitment", key: "recruitment", section: "people", icon: Users },
  {
    href: "/admin/recruitment/applications",
    key: "applications",
    section: "people",
    icon: Users,
  },
  { href: "/admin/support", key: "support", section: "platform", icon: MessageSquare },
  { href: "/admin/notifications", key: "notifications", section: "platform", icon: Bell },
  { href: "/admin/email-logs", key: "emailLogs", section: "platform", icon: Mail },
  { href: "/admin/uploads", key: "uploads", section: "platform", icon: FileArchive },
  { href: "/admin/analytics", key: "analytics", section: "platform", icon: ChartNoAxesCombined },
  { href: "/admin/security-audit", key: "securityAudit", section: "platform", icon: ShieldCheck },
];

export function AdminShell({
  children,
  adminName,
  role,
  permissions: initialPermissions,
}: {
  children: React.ReactNode;
  adminName: string;
  role: UserRole;
  permissions?: Permission[];
}) {
  const { language, setLanguage } = useLanguage();
  const auth = useAuth();
  const permissions = initialPermissions ?? auth.permissions;
  const broad = permissions.includes("platform.manage");
  const networkAccess = permissions.some((permission) =>
    permission === "members.read" || permission === "opportunities.manage" || permission === "audit.read" || permission === "email.manage",
  );
  const visibleLinks = adminLinks.filter((item) => {
    if (item.href === "/admin/memberships") return role === "super_admin";
    if (item.href === "/admin/security-audit") return role === "super_admin";
    if (item.href === "/admin/recruitment") return broad || networkAccess;
    if (item.href === "/admin/recruitment/applications") return broad || permissions.includes("recruitment.read");
    return broad;
  });
  const shellCopy = adminShellText[language];
  const label = (item: (typeof adminLinks)[number]) => shellCopy[item.key as keyof typeof shellCopy];
  const pathname = usePathname();
  const router = useRouter();
  const supabase = React.useMemo(() => createClient(), []);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const sectionLabel = (section: string) => ({
    operations: shellCopy.operations,
    accounts: shellCopy.access,
    people: shellCopy.people,
    platform: shellCopy.platform,
  })[section as "operations" | "accounts" | "people" | "platform"];
  const navigation = () => {
    let previousSection = "";
    return visibleLinks.map((item) => {
      const Icon = item.icon;
      const active = item.href === "/admin" || item.href === "/admin/recruitment" ? pathname === item.href : pathname.startsWith(item.href);
      const sectionHeading = previousSection === item.section ? null : <p className="px-3 pb-1 pt-5 text-[10px] font-bold uppercase tracking-wider text-white/40">{sectionLabel(item.section)}</p>;
      previousSection = item.section;
      return <React.Fragment key={item.href}>{sectionHeading}<Link href={item.href} onClick={() => setMobileOpen(false)} aria-current={active ? "page" : undefined} className={cn("flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-semibold transition-colors", active ? "bg-corporate-green text-white" : "text-white/65 hover:bg-white/[0.06] hover:text-white")}><Icon className="size-4 shrink-0" /><span className="min-w-0">{label(item)}</span></Link></React.Fragment>;
    });
  };

  React.useEffect(() => {
    if (!mobileOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [mobileOpen]);

  const logout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      router.push("/admin/login");
      router.refresh();
    } catch {
      toast.error(operationsText[language].failed);
    }
  };

  return (
    <div className="dark min-h-screen bg-[#0f1116] text-white" dir={language === "ar" ? "rtl" : "ltr"}>
      <header className="sticky top-0 z-40 flex h-[68px] items-center justify-between gap-3 border-b border-white/10 bg-[#101217]/95 px-4 backdrop-blur-xl sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button type="button" className="inline-flex size-10 shrink-0 items-center justify-center rounded-md border border-white/10 hover:bg-white/5 xl:hidden" aria-label={mobileOpen ? shellCopy.close : shellCopy.menu} aria-expanded={mobileOpen} onClick={() => setMobileOpen((open) => !open)}>
            {mobileOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
          <Link href="/admin" className="shrink-0" aria-label={`COMIPRO · ${shellCopy.title}`}><BrandLogo compact onDark /></Link>
          <span className="hidden border-s border-white/10 ps-4 text-sm font-semibold text-white/75 sm:inline">{shellCopy.title}</span>
        </div>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <div className="flex items-center rounded-md border border-white/10 p-1" aria-label={shellCopy.language}>
            {(["en", "fr", "ar"] as const).map((lang) => <button key={lang} type="button" aria-pressed={language === lang} onClick={() => setLanguage(lang)} className={cn("min-h-9 min-w-9 rounded px-2 text-xs font-bold", language === lang ? "bg-white/10 text-white" : "text-white/55 hover:text-white")}>{lang === "ar" ? "عربي" : lang.toUpperCase()}</button>)}
          </div>
          <Link href="/" className="hidden min-h-10 items-center rounded-md border border-white/10 px-3 text-sm font-semibold text-white/75 hover:bg-white/5 sm:inline-flex">{shellCopy.home}</Link>
          <WorkspaceSwitch compactOnMobile className="inline-flex min-h-10 items-center gap-2 rounded-md bg-corporate-green px-3 text-sm font-bold text-white hover:bg-corporate-green/90" />
        </div>
      </header>

      <aside className="fixed bottom-0 start-0 top-[68px] z-30 hidden w-64 overflow-y-auto border-e border-white/10 bg-[#101217] p-4 xl:block">
        <div className="mb-5 flex items-center gap-3 rounded-lg border border-white/10 bg-white/[0.03] p-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-corporate-green text-white"><ShieldCheck className="size-5" /></div>
          <div className="min-w-0"><p className="truncate text-sm font-bold">{adminName}</p><p className="truncate text-xs text-white/55">{roleLabels[language][role]}</p></div>
        </div>
        <nav className="space-y-1" aria-label={shellCopy.title}>{navigation()}</nav>
        <button type="button" onClick={logout} className="mt-5 flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-sm font-semibold text-red-300 hover:bg-red-500/10"><LogOut className="size-4" />{shellCopy.logout}</button>
      </aside>

      {mobileOpen && <div className="fixed inset-0 top-[68px] z-30 xl:hidden">
        <button type="button" className="absolute inset-0 bg-black/65" aria-label={shellCopy.close} onClick={() => setMobileOpen(false)} />
        <aside className="relative h-full w-[min(20rem,88vw)] overflow-y-auto border-e border-white/10 bg-[#101217] p-4 shadow-2xl">
          <div className="mb-5 flex items-center gap-3 rounded-lg border border-white/10 bg-white/[0.03] p-3"><div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-corporate-green"><ShieldCheck className="size-5" /></div><div className="min-w-0"><p className="truncate text-sm font-bold">{adminName}</p><p className="truncate text-xs text-white/55">{roleLabels[language][role]}</p></div></div>
          <nav className="space-y-1" aria-label={shellCopy.title}>{navigation()}</nav>
          <button type="button" onClick={logout} className="mt-5 flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-sm font-semibold text-red-300 hover:bg-red-500/10"><LogOut className="size-4" />{shellCopy.logout}</button>
        </aside>
      </div>}

      <main className="min-w-0 px-4 py-5 sm:px-6 xl:ms-64 xl:px-8 xl:py-7">{children}</main>
    </div>
  );
}
