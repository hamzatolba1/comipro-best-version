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
  Users,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import React from "react";
import { BrandLogo } from "@/components/brand-logo";

const adminLinks = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", icon: PackageCheck },
  { href: "/admin/services", label: "Services", icon: Wrench },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/recruitment", label: "Recruitment", icon: Users },
  { href: "/admin/recruitment/applications", label: "Candidatures", icon: Users },
  { href: "/admin/support", label: "Support", icon: MessageSquare },
  { href: "/admin/notifications", label: "Notifications", icon: Bell },
  { href: "/admin/email-logs", label: "Email logs", icon: Mail },
  { href: "/admin/uploads", label: "Uploads", icon: FileArchive },
  { href: "/admin/analytics", label: "Analytics", icon: ChartNoAxesCombined },
];

export function AdminShell({ children, adminName }: { children: React.ReactNode; adminName: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = React.useMemo(() => createClient(), []);

  const logout = async () => {
    await supabase.auth.signOut();
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <div className="dark min-h-screen bg-[#0f1116] pt-20 text-white">
      <aside className="fixed bottom-0 left-0 top-20 z-30 hidden w-72 overflow-y-auto border-r border-white/10 bg-black/25 p-4 backdrop-blur-xl xl:block">
        <Link href="/admin" className="mb-5 block" aria-label="COMIPRO administration"><BrandLogo /></Link>
        <div className="mb-4 rounded-3xl border border-white/10 bg-white/[0.04] p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-corporate-green text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-black">{adminName}</p>
              <p className="text-xs text-white/50">Comipro admin panel</p>
            </div>
          </div>
        </div>

        <nav className="space-y-1" aria-label="Admin navigation">
          {adminLinks.map((item) => {
            const Icon = item.icon;
            const active = item.href === "/admin" || item.href === "/admin/recruitment" ? pathname === item.href : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold transition",
                  active ? "bg-corporate-green text-white shadow-lg shadow-corporate-green/20" : "text-white/62 hover:bg-white/8 hover:text-white"
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={logout}
          className="mt-6 flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold text-red-300 transition hover:bg-red-500/10"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </aside>

      <div className="border-b border-white/10 bg-black/20 px-4 py-3 xl:hidden">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {adminLinks.map((item) => {
            const active = item.href === "/admin" || item.href === "/admin/recruitment" ? pathname === item.href : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "whitespace-nowrap rounded-full px-4 py-2 text-xs font-black",
                  active ? "bg-corporate-green text-white" : "bg-white/8 text-white/70"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </div>

      <main className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8 xl:ml-72 xl:w-[calc(100%-18rem)] xl:max-w-none">
        {children}
      </main>
    </div>
  );
}
