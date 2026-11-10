"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  CreditCard,
  Heart,
  Headphones,
  LayoutDashboard,
  Lock,
  Package,
  MessageSquare,
  Settings,
  User,
  LogOut,
} from "lucide-react";
import React from "react";
import { Reveal } from "@/components/reveal";
import { createClient } from "@/lib/supabase/client";
import { WorkspaceSwitch } from "@/components/auth/workspace-switch";
import { useLanguage } from "@/i18n/language-context";
import { dashboardText } from "@/i18n/dashboard";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  const { language } = useLanguage();
  const t = dashboardText[language];

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const menu = [
    {
      name: t.nav[0],
      href: "/dashboard",
      icon: <LayoutDashboard className="w-5 h-5" />,
    },
    {
      name: t.nav[1],
      href: "/dashboard/profile",
      icon: <User className="w-5 h-5" />,
    },
    {
      name: t.nav[2],
      href: "/dashboard/orders",
      icon: <Package className="w-5 h-5" />,
    },
    {
      name: t.nav[3],
      href: "/dashboard/messages",
      icon: <MessageSquare className="w-5 h-5" />,
    },
    {
      name: t.nav[4],
      href: "/dashboard/notifications",
      icon: <Bell className="w-5 h-5" />,
    },
    {
      name: t.nav[5],
      href: "/dashboard/saved",
      icon: <Heart className="w-5 h-5" />,
    },
    {
      name: t.nav[6],
      href: "/dashboard/billing",
      icon: <CreditCard className="w-5 h-5" />,
    },
    {
      name: t.nav[7],
      href: "/dashboard/support",
      icon: <Headphones className="w-5 h-5" />,
    },
    {
      name: t.nav[8],
      href: "/dashboard/security",
      icon: <Lock className="w-5 h-5" />,
    },
    {
      name: t.nav[9],
      href: "/dashboard/settings",
      icon: <Settings className="w-5 h-5" />,
    },
  ];

  return (
    <div lang={language} dir={language === "ar" ? "rtl" : "ltr"} className="flex min-h-screen bg-background pt-20">
      {/* Sidebar Desktop */}
      <aside className="fixed start-0 hidden h-[calc(100vh-80px)] w-64 flex-col overflow-y-auto border-e border-border/40 bg-zinc-50 p-6 dark:bg-zinc-900/50 md:flex">
        <nav className="space-y-2 flex-grow">
          {menu.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${
                  isActive
                    ? "bg-corporate-green text-white shadow-md shadow-corporate-green/20"
                    : "text-foreground/70 hover:bg-zinc-200 dark:hover:bg-zinc-800 hover:text-foreground"
                }`}
              >
                {item.icon}
                {item.name}
              </Link>
            );
          })}
        </nav>
        <div className="pt-6 border-t border-border/40 mt-auto">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"
          >
            <LogOut className="w-5 h-5" />
            {t.logout}
          </button>
        </div>
      </aside>

      {/* Mobile Nav Header */}
      <div className="fixed inset-x-0 top-20 z-20 flex gap-2 overflow-x-auto border-b border-border/40 bg-background p-4 md:hidden">
        {menu.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2 px-3 py-2 whitespace-nowrap rounded-lg transition-all text-sm font-medium ${
                isActive
                  ? "bg-corporate-green text-white"
                  : "bg-muted text-foreground/70 hover:bg-zinc-200 dark:hover:bg-zinc-800"
              }`}
            >
              {item.icon}
              {item.name}
            </Link>
          );
        })}
      </div>

      {/* Main Content */}
      <main className="mt-16 flex-1 overflow-hidden p-6 sm:p-8 md:ms-64 md:mt-0 lg:p-12">
        <WorkspaceSwitch className="mb-5 inline-flex min-h-11 items-center gap-2 rounded-md border border-corporate-green/40 bg-corporate-green/10 px-4 py-2 font-semibold text-corporate-green hover:bg-corporate-green/20" />
        <Reveal>{children}</Reveal>
      </main>
    </div>
  );
}
