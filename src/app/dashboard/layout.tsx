"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, CreditCard, Heart, Headphones, LayoutDashboard, Lock, Package, MessageSquare, Settings, User, LogOut } from "lucide-react";
import React from "react";
import { Reveal } from "@/components/reveal";
import { createClient } from "@/lib/supabase/client";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const router = useRouter();
    const supabase = createClient();

    const handleLogout = async () => {
        await supabase.auth.signOut();
        router.push("/login");
        router.refresh();
    };

    const menu = [
        { name: "Overview", href: "/dashboard", icon: <LayoutDashboard className="w-5 h-5" /> },
        { name: "My profile", href: "/dashboard/profile", icon: <User className="w-5 h-5" /> },
        { name: "My orders", href: "/dashboard/orders", icon: <Package className="w-5 h-5" /> },
        { name: "Messages", href: "/dashboard/messages", icon: <MessageSquare className="w-5 h-5" /> },
        { name: "Notifications", href: "/dashboard/notifications", icon: <Bell className="w-5 h-5" /> },
        { name: "Saved Services", href: "/dashboard/saved", icon: <Heart className="w-5 h-5" /> },
        { name: "Billing", href: "/dashboard/billing", icon: <CreditCard className="w-5 h-5" /> },
        { name: "Support Tickets", href: "/dashboard/support", icon: <Headphones className="w-5 h-5" /> },
        { name: "Security", href: "/dashboard/security", icon: <Lock className="w-5 h-5" /> },
        { name: "Settings", href: "/dashboard/settings", icon: <Settings className="w-5 h-5" /> },
    ];

    return (
        <div className="flex min-h-screen bg-background pt-20">
            {/* Sidebar Desktop */}
            <aside className="hidden md:flex flex-col w-64 border-r border-border/40 bg-zinc-50 dark:bg-zinc-900/50 p-6 fixed h-[calc(100vh-80px)] overflow-y-auto">
                <nav className="space-y-2 flex-grow">
                    {menu.map((item, index) => {
                        const isActive = pathname === item.href;
                        return (
                            <Link 
                                key={index} 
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
                        Log out
                    </button>
                </div>
            </aside>

            {/* Mobile Nav Header */}
            <div className="md:hidden fixed z-20 top-20 left-0 right-0 border-b border-border/40 bg-background flex overflow-x-auto p-4 gap-2">
                 {menu.map((item, index) => {
                        const isActive = pathname === item.href;
                        return (
                            <Link 
                                key={index} 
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
            <main className="flex-1 md:ml-64 p-6 sm:p-8 lg:p-12 mt-16 md:mt-0 overflow-hidden">
                <Reveal>
                    {children}
                </Reveal>
            </main>
        </div>
    );
}
