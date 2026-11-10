"use client";

import { createClient } from "@/lib/supabase/client";
import { PlusCircle, Loader2, Edit, Trash2 } from "lucide-react";
import Link from "next/link";
import React, { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useLanguage } from "@/i18n/language-context";
import { dashboardPageText } from "@/i18n/dashboard-pages";

type UserService = {
    id: string;
    title: string;
    description: string | null;
    category: string | null;
    price: number;
};

export default function MyServicesPage() {
    const { language } = useLanguage();
    const t = dashboardPageText[language].serviceManagement;
    const supabase = useMemo(() => createClient(), []);
    const [services, setServices] = useState<UserService[]>([]);
    const [loading, setLoading] = useState(true);
    const [deletingId, setDeletingId] = useState<string | null>(null);

    useEffect(() => {
        async function fetchServices() {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            const { data } = await supabase
                .from("services")
                .select("*")
                .eq("user_id", user.id)
                .order("created_at", { ascending: false });

            setServices((data || []) as UserService[]);
            setLoading(false);
        }
        fetchServices();
    }, [supabase]);

    const handleDelete = async (id: string) => {
        if (!window.confirm(t.list.confirmDelete)) return;
        
        setDeletingId(id);
        const { error } = await supabase.from("services").delete().eq("id", id);
        
        if (error) {
            toast.error(t.list.deleteFailed);
        } else {
            toast.success(t.list.deleted);
            setServices(services.filter(s => s.id !== id));
        }
        setDeletingId(null);
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <Loader2 className="w-8 h-8 animate-spin text-corporate-green" />
            </div>
        );
    }

    return (
        <div className="space-y-8">
            <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold mb-2">{t.list.title}</h1>
                    <p className="text-muted-foreground">{t.list.description}</p>
                </div>
                <Link 
                    href="/dashboard/services/create" 
                    className="flex items-center gap-2 px-6 py-3 bg-corporate-green hover:bg-corporate-green-hover text-white rounded-xl font-semibold transition-all"
                >
                    <PlusCircle className="w-5 h-5" />
                    {t.list.create}
                </Link>
            </header>

            {services.length === 0 ? (
                <div className="bg-white dark:bg-[#1D2027] border border-border/40 rounded-3xl p-12 text-center shadow-sm">
                    <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                        <PlusCircle className="w-8 h-8 text-muted-foreground" />
                    </div>
                    <h3 className="text-xl font-bold mb-2">{t.list.emptyTitle}</h3>
                    <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                        {t.list.emptyDescription}
                    </p>
                    <Link 
                        href="/dashboard/services/create" 
                        className="inline-flex items-center gap-2 px-6 py-3 bg-corporate-black dark:bg-white text-white dark:text-black hover:opacity-90 rounded-xl font-semibold transition-all"
                    >
                        {t.list.createNew}
                    </Link>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4">
                    {services.map((service) => (
                        <div key={service.id} className="bg-white dark:bg-[#1D2027] border border-border/40 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-6 hover:shadow-md transition-shadow">
                            <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                    <h3 className="text-lg font-bold">{service.title}</h3>
                                    <span className="px-3 py-1 bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold rounded-full">
                                        {t.categoryLabels[service.category as keyof typeof t.categoryLabels] ?? service.category}
                                    </span>
                                </div>
                                <p className="text-sm text-muted-foreground line-clamp-2 max-w-3xl mb-4">
                                    {service.description || t.list.noDescription}
                                </p>
                                <div className="text-corporate-green font-bold text-lg">
                                    ${service.price}
                                </div>
                            </div>
                            
                            <div className="flex items-center gap-3">
                                <button onClick={() => toast(t.list.editComing)} className="p-3 text-muted-foreground hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl transition-all" title={t.list.edit} aria-label={t.list.edit}>
                                    <Edit className="w-5 h-5" />
                                </button>
                                <button 
                                    onClick={() => handleDelete(service.id)}
                                    disabled={deletingId === service.id}
                                    className="p-3 text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl transition-all disabled:opacity-50"
                                    title={t.list.delete}
                                    aria-label={t.list.delete}
                                >
                                    {deletingId === service.id ? <Loader2 className="w-5 h-5 animate-spin" /> : <Trash2 className="w-5 h-5" />}
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
