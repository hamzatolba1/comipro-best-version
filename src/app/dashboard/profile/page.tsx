"use client";

import { createClient } from "@/lib/supabase/client";
import { Building2, Camera, Home, Loader2, Lock, Mail, MapPin, Phone, Save, UserCircle } from "lucide-react";
import React, { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

type Profile = {
    full_name: string | null;
    first_name: string | null;
    last_name: string | null;
    phone: string | null;
    address: string | null;
    company_name: string | null;
    country: string | null;
    city: string | null;
    description: string | null;
    avatar_url: string | null;
};

export default function ProfilePage() {
    const supabase = useMemo(() => createClient(), []);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [email, setEmail] = useState("");
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [phone, setPhone] = useState("");
    const [address, setAddress] = useState("");
    const [companyName, setCompanyName] = useState("");
    const [country, setCountry] = useState("");
    const [city, setCity] = useState("");
    const [description, setDescription] = useState("");
    const [avatarUrl, setAvatarUrl] = useState("");
    const [newPassword, setNewPassword] = useState("");

    useEffect(() => {
        async function loadProfile() {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                setLoading(false);
                return;
            }

            const { data } = await supabase
                .from("profiles")
                .select("full_name, first_name, last_name, phone, address, company_name, country, city, description, avatar_url")
                .eq("id", user.id)
                .single();

            const profile = data as Profile | null;
            const fallbackName = (user.user_metadata?.full_name as string) || (user.user_metadata?.name as string) || "";
            const parts = fallbackName.split(" ");

            setEmail(user.email ?? "");
            setFirstName(profile?.first_name || parts[0] || "");
            setLastName(profile?.last_name || parts.slice(1).join(" ") || "");
            setPhone(profile?.phone || "");
            setAddress(profile?.address || "");
            setCompanyName(profile?.company_name || "");
            setCountry(profile?.country || "");
            setCity(profile?.city || "");
            setDescription(profile?.description || "");
            setAvatarUrl(profile?.avatar_url || "");
            setLoading(false);
        }

        loadProfile();
    }, [supabase]);

    const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith("image/")) {
            toast.error("Please upload an image file.");
            return;
        }

        if (file.size > 1_500_000) {
            toast.error("Image must be smaller than 1.5 MB.");
            return;
        }

        const reader = new FileReader();
        reader.onload = () => setAvatarUrl(String(reader.result));
        reader.readAsDataURL(file);
    };

    const handleSave = async (event: React.FormEvent) => {
        event.preventDefault();
        setSaving(true);

        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            toast.error("Not authenticated");
            setSaving(false);
            return;
        }

        if (!firstName.trim()) {
            toast.error("First name is required.");
            setSaving(false);
            return;
        }

        const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
        const { error } = await supabase.from("profiles").upsert({
            id: user.id,
            email: user.email,
            full_name: fullName,
            first_name: firstName.trim(),
            last_name: lastName.trim(),
            phone: phone.trim(),
            address: address.trim(),
            company_name: companyName.trim(),
            country: country.trim(),
            city: city.trim(),
            description: description.trim(),
            avatar_url: avatarUrl,
            updated_at: new Date().toISOString(),
        });

        if (error) {
            toast.error(error.message);
            setSaving(false);
            return;
        }

        if (newPassword) {
            if (newPassword.length < 6) {
                toast.error("Password must be at least 6 characters.");
                setSaving(false);
                return;
            }
            const { error: passwordError } = await supabase.auth.updateUser({ password: newPassword });
            if (passwordError) {
                toast.error(passwordError.message);
                setSaving(false);
                return;
            }
            setNewPassword("");
        }

        toast.success("Profile updated successfully.");
        setSaving(false);
    };

    if (loading) {
        return (
            <div className="flex min-h-[400px] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-corporate-green" />
            </div>
        );
    }

    return (
        <div className="max-w-6xl space-y-8">
            <header>
                <p className="text-sm font-bold uppercase tracking-wider text-corporate-green">Profile settings</p>
                <h1 className="mt-1 text-3xl font-black">Professional identity</h1>
                <p className="mt-2 text-muted-foreground">Manage your account details, profile picture, contact information, and security.</p>
            </header>

            <div className="grid gap-8 lg:grid-cols-[340px_1fr]">
                <aside className="h-fit overflow-hidden rounded-[2rem] border border-border/60 bg-white shadow-sm dark:bg-[#1D2027]">
                    <div className="h-28 bg-gradient-to-r from-corporate-green to-teal-500" />
                    <div className="-mt-12 p-6 text-center">
                        <div className="mx-auto h-28 w-28 overflow-hidden rounded-full border-4 border-background bg-muted shadow-xl">
                            {avatarUrl ? (
                                <img src={avatarUrl} alt="Profile" className="h-full w-full object-cover" />
                            ) : (
                                <UserCircle className="h-full w-full p-5 text-muted-foreground" />
                            )}
                        </div>
                        <h2 className="mt-4 text-xl font-black">{`${firstName} ${lastName}`.trim() || "Comipro Member"}</h2>
                        <p className="mt-1 text-sm text-muted-foreground">{companyName || "Client account"}</p>
                        <div className="mt-5 space-y-3 text-left text-sm">
                            <div className="flex items-center gap-3 rounded-2xl bg-muted/60 p-3"><Mail className="h-4 w-4 text-corporate-green" /> {email}</div>
                            <div className="flex items-center gap-3 rounded-2xl bg-muted/60 p-3"><Phone className="h-4 w-4 text-corporate-green" /> {phone || "No phone yet"}</div>
                            <div className="flex items-center gap-3 rounded-2xl bg-muted/60 p-3"><MapPin className="h-4 w-4 text-corporate-green" /> {[city, country].filter(Boolean).join(", ") || "No location yet"}</div>
                        </div>
                    </div>
                </aside>

                <form onSubmit={handleSave} className="rounded-[2rem] border border-border/60 bg-white p-6 shadow-sm dark:bg-[#1D2027] sm:p-8">
                    <div className="mb-8 flex flex-col gap-5 border-b border-border/60 pb-6 sm:flex-row sm:items-center">
                        <label className="group relative flex h-20 w-20 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-muted">
                            {avatarUrl ? <img src={avatarUrl} alt="Profile preview" className="h-full w-full object-cover" /> : <Camera className="h-7 w-7 text-muted-foreground" />}
                            <span className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 transition group-hover:opacity-100">
                                <Camera className="h-6 w-6 text-white" />
                            </span>
                            <input type="file" accept="image/*" className="sr-only" onChange={handleImageUpload} />
                        </label>
                        <div>
                            <h2 className="text-xl font-black">Profile picture</h2>
                            <p className="text-sm text-muted-foreground">Upload a square image under 1.5 MB. It is saved directly to your profile.</p>
                        </div>
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                        <Field label="First name" value={firstName} onChange={setFirstName} required icon={<UserCircle className="h-4 w-4" />} />
                        <Field label="Last name" value={lastName} onChange={setLastName} icon={<UserCircle className="h-4 w-4" />} />
                        <Field label="Phone number" value={phone} onChange={setPhone} icon={<Phone className="h-4 w-4" />} />
                        <Field label="Company name" value={companyName} onChange={setCompanyName} icon={<Building2 className="h-4 w-4" />} />
                        <Field label="Country" value={country} onChange={setCountry} icon={<MapPin className="h-4 w-4" />} />
                        <Field label="City" value={city} onChange={setCity} icon={<MapPin className="h-4 w-4" />} />
                        <div className="space-y-2 sm:col-span-2">
                            <label className="text-sm font-bold">Address</label>
                            <div className="flex items-center gap-3 rounded-2xl border border-border bg-background px-4 py-3">
                                <Home className="h-4 w-4 text-corporate-green" />
                                <input value={address} onChange={(event) => setAddress(event.target.value)} className="min-w-0 flex-1 bg-transparent font-medium outline-none" />
                            </div>
                        </div>
                        <div className="space-y-2 sm:col-span-2">
                            <label className="text-sm font-bold">Profile description</label>
                            <textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={4} className="w-full rounded-2xl border border-border bg-background px-4 py-3 font-medium outline-none focus:ring-2 focus:ring-corporate-green" placeholder="Tell Comipro support about your business, industry, and goals." />
                        </div>
                    </div>

                    <div className="mt-8 rounded-3xl border border-border/60 bg-muted/40 p-5">
                        <div className="flex items-center gap-2 font-black"><Lock className="h-4 w-4 text-corporate-green" /> Security</div>
                        <p className="mt-1 text-sm text-muted-foreground">Leave empty if you do not want to change your password.</p>
                        <input type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="New password" className="mt-4 h-12 w-full rounded-2xl border border-border bg-background px-4 font-medium outline-none focus:ring-2 focus:ring-corporate-green" />
                    </div>

                    <div className="mt-8 flex justify-end">
                        <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-2xl bg-corporate-green px-6 py-3 font-black text-white shadow-sm transition hover:bg-corporate-green-hover disabled:opacity-60">
                            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                            Save profile
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

function Field({ label, value, onChange, icon, required = false }: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    icon: React.ReactNode;
    required?: boolean;
}) {
    return (
        <div className="space-y-2">
            <label className="text-sm font-bold">{label} {required && <span className="text-red-500">*</span>}</label>
            <div className="flex items-center gap-3 rounded-2xl border border-border bg-background px-4 py-3">
                <span className="text-corporate-green">{icon}</span>
                <input value={value} onChange={(event) => onChange(event.target.value)} required={required} className="min-w-0 flex-1 bg-transparent font-medium outline-none" />
            </div>
        </div>
    );
}
