"use client";

import { createClient } from "@/lib/supabase/client";
import { Reveal } from "@/components/reveal";
import { SocialAuthButtons } from "@/components/auth/social-auth-buttons";
import Link from "next/link";
import { Mail, Lock, ArrowRight, User, Globe, MapPin, Camera } from "lucide-react";
import React, { useState } from "react";
import { useRouter } from "next/navigation";

export default function SignupPage() {
    const router = useRouter();
    const supabase = createClient();

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [country, setCountry] = useState("");
    const [city, setCity] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        const { data, error: signUpError } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: {
                    full_name: name,
                    name,
                    country,
                    city,
                },
            },
        });

        if (signUpError) {
            setError(signUpError.message);
            setLoading(false);
            return;
        }

        if (data.user && data.session) {
            const { error: profileError } = await supabase.from("profiles").upsert({
                id: data.user.id,
                full_name: name,
                email,
                country,
                city,
            });

            if (profileError) {
                setError(profileError.message);
                setLoading(false);
                return;
            }
        }

        if (!data.session) {
            router.push("/login?message=check-email");
            return;
        }

        router.push("/dashboard");
        router.refresh();
    };

    return (
        <main className="min-h-screen pt-20 flex bg-background">
            <div className="w-full lg:w-1/2 flex items-center justify-center p-8 sm:p-12 lg:p-16 relative overflow-y-auto">
                <div className="absolute top-4 right-4 bg-corporate-green/10 w-64 h-64 rounded-full blur-3xl opacity-50 pointer-events-none"></div>

                <div className="w-full max-w-lg relative z-10 py-8">
                    <Reveal>
                        <div className="mb-8 text-center lg:text-left">
                            <h1 className="text-4xl font-bold tracking-tight mb-3">Create Account</h1>
                            <p className="text-muted-foreground">Join Comipro to scale your operations internationally.</p>
                        </div>
                    </Reveal>

                    <Reveal delay={0.1}>
                        <div className="mb-6">
                            <SocialAuthButtons nextPath="/dashboard" mode="signup" />
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-5">

                            <div className="flex justify-center lg:justify-start mb-6">
                                <div className="relative group cursor-pointer">
                                    <div className="w-24 h-24 rounded-full bg-muted border-2 border-dashed border-border flex items-center justify-center overflow-hidden transition-all group-hover:border-corporate-green">
                                        <Camera className="w-8 h-8 text-muted-foreground group-hover:text-corporate-green transition-colors" />
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-5">
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-foreground/80" htmlFor="name">Full Name</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-muted-foreground">
                                            <User className="h-5 w-5" />
                                        </div>
                                        <input
                                            id="name"
                                            type="text"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            placeholder="John Doe"
                                            className="w-full pl-10 pr-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-corporate-green focus:border-transparent transition-all"
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-foreground/80" htmlFor="email">Email address</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-muted-foreground">
                                            <Mail className="h-5 w-5" />
                                        </div>
                                        <input
                                            id="email"
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            placeholder="you@company.com"
                                            className="w-full pl-10 pr-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-corporate-green focus:border-transparent transition-all"
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold text-foreground/80" htmlFor="country">Country</label>
                                        <div className="relative">
                                            <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-muted-foreground">
                                                <Globe className="h-5 w-5" />
                                            </div>
                                            <select id="country" className="w-full pl-10 pr-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-corporate-green focus:border-transparent transition-all appearance-none" required value={country} onChange={(e) => setCountry(e.target.value)}>
                                                <option value="" disabled>Select country</option>
                                                <option value="ma">Morocco</option>
                                                <option value="fr">France</option>
                                                <option value="mr">Mauritania</option>
                                                <option value="us">United States</option>
                                                <option value="uk">United Kingdom</option>
                                            </select>
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold text-foreground/80" htmlFor="city">City</label>
                                        <div className="relative">
                                            <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-muted-foreground">
                                                <MapPin className="h-5 w-5" />
                                            </div>
                                            <input
                                                id="city"
                                                type="text"
                                                value={city}
                                                onChange={(e) => setCity(e.target.value)}
                                                placeholder="Casablanca"
                                                className="w-full pl-10 pr-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-corporate-green focus:border-transparent transition-all"
                                                required
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-foreground/80" htmlFor="password">Password</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-muted-foreground">
                                            <Lock className="h-5 w-5" />
                                        </div>
                                        <input
                                            id="password"
                                            type="password"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            placeholder="••••••••"
                                            className="w-full pl-10 pr-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-corporate-green focus:border-transparent transition-all"
                                            required
                                            minLength={6}
                                        />
                                    </div>
                                </div>
                            </div>

                            {error && (
                                <div className="p-3 rounded-lg bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 text-sm font-semibold">
                                    {error}
                                </div>
                            )}

                            <div className="pt-2">
                                <button type="submit" disabled={loading} className="w-full py-3.5 px-4 bg-corporate-green hover:bg-corporate-green-hover text-white rounded-xl font-semibold shadow-md transition-all flex items-center justify-center gap-2 group disabled:opacity-70">
                                    {loading ? "Creating account..." : "Create Account"}
                                    <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                                </button>
                            </div>
                        </form>
                    </Reveal>

                    <Reveal delay={0.2}>
                        <div className="mt-8 pt-6 border-t border-border/40 text-center">
                            <p className="text-sm text-muted-foreground">
                                Already have an account?{" "}
                                <Link href="/login" className="text-corporate-green font-semibold hover:underline">Sign in</Link>
                            </p>
                        </div>
                    </Reveal>
                </div>
            </div>

            <div className="hidden lg:flex lg:w-1/2 relative bg-zinc-900 border-l border-border/40 overflow-hidden items-center justify-center">
                <div className="absolute inset-0 bg-gradient-to-br from-corporate-green/20 to-transparent mix-blend-overlay"></div>
                <img
                    src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&q=80&w=1000"
                    alt="Data Dashboard"
                    className="absolute inset-0 w-full h-full object-cover opacity-50 mix-blend-luminosity hover:mix-blend-normal transition-all duration-1000"
                />
            </div>
        </main>
    );
}
