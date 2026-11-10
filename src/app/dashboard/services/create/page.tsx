"use client";

import { createClient } from "@/lib/supabase/client";
import { Loader2, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useState } from "react";
import { toast } from "sonner";
import { useLanguage } from "@/i18n/language-context";
import { dashboardPageText } from "@/i18n/dashboard-pages";

export default function CreateServicePage() {
    const { language } = useLanguage();
    const t = dashboardPageText[language].serviceManagement;
    const supabase = createClient();
    const router = useRouter();
    const [saving, setSaving] = useState(false);
    
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [price, setPrice] = useState("");
    const [category, setCategory] = useState("Web Development");

    const categories = [
        "Web Development",
        "Design",
        "Marketing",
        "Writing",
        "Consulting",
        "Video & Animation",
        "Other"
    ];

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title || !price) {
            toast.error(t.form.required);
            return;
        }

        setSaving(true);
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            toast.error(t.form.authRequired);
            setSaving(false);
            return;
        }

        const { error } = await supabase
            .from("services")
            .insert({
                user_id: user.id,
                title,
                description,
                price: parseFloat(price),
                category
            });

        setSaving(false);

        if (error) {
            toast.error(t.form.createFailed);
        } else {
            toast.success(t.form.created);
            router.push("/dashboard/services");
        }
    };

    return (
        <div className="max-w-3xl">
            <header className="mb-8 flex items-center gap-4">
                <Link href="/dashboard/services" className="p-2 bg-white dark:bg-[#1D2027] border border-border/40 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 rounded-xl transition-all">
                    <ArrowLeft className="w-5 h-5" />
                </Link>
                <div>
                    <h1 className="text-3xl font-bold mb-1">{t.form.title}</h1>
                    <p className="text-muted-foreground">{t.form.description}</p>
                </div>
            </header>

            <form onSubmit={handleSubmit} className="bg-white dark:bg-[#1D2027] border border-border/40 rounded-3xl p-8 shadow-sm space-y-6">
                <div className="space-y-2">
                    <label className="text-sm font-semibold" htmlFor="title">{t.form.serviceTitle} <span className="text-red-500">*</span></label>
                    <input 
                        id="title" 
                        type="text" 
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder={t.form.titlePlaceholder}
                        className="w-full px-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-corporate-green transition-shadow" 
                        required
                    />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <label className="text-sm font-semibold" htmlFor="price">{t.form.price} <span className="text-red-500">*</span></label>
                        <input 
                            id="price" 
                            type="number" 
                            min="0"
                            step="0.01"
                            value={price}
                            onChange={(e) => setPrice(e.target.value)}
                            placeholder="99.00"
                            className="w-full px-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-corporate-green transition-shadow" 
                            required
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-semibold" htmlFor="category">{t.form.category}</label>
                        <select 
                            id="category" 
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            className="w-full px-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-corporate-green appearance-none transition-shadow"
                        >
                            {categories.map((cat) => (
                                <option key={cat} value={cat}>{t.categoryLabels[cat as keyof typeof t.categoryLabels]}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-semibold" htmlFor="description">{t.form.descriptionLabel}</label>
                    <textarea 
                        id="description" 
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        rows={5}
                        placeholder={t.form.descriptionPlaceholder}
                        className="w-full px-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-corporate-green resize-none transition-shadow" 
                    />
                </div>

                <div className="flex justify-end pt-4 border-t border-border/40">
                    <button 
                        type="submit" 
                        disabled={saving}
                        className="px-6 py-3 bg-corporate-green hover:bg-corporate-green-hover text-white rounded-xl font-semibold transition-all shadow-sm shadow-corporate-green/20 disabled:opacity-70 flex items-center gap-2"
                    >
                        {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                        {saving ? t.form.publishing : t.form.publish}
                    </button>
                </div>
            </form>
        </div>
    );
}
