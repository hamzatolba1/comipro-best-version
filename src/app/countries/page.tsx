import { offlineCategories, supportedCountries } from "@/lib/services/catalog";
import { ArrowRight, MapPin } from "lucide-react";
import Link from "next/link";

export const metadata = {
    title: "Countries | Comipro",
    description: "Comipro offline service availability in Morocco, France, and Mauritania.",
};

export default function CountriesPage() {
    return (
        <main className="min-h-screen bg-background pt-24 pb-24">
            <section className="mx-auto max-w-7xl px-4 sm:px-6">
                <div className="rounded-[2rem] border border-border/60 bg-[#101318] p-8 text-white shadow-2xl sm:p-12">
                    <p className="text-sm font-bold uppercase tracking-wider text-emerald-300">Country-based operations</p>
                    <h1 className="mt-3 max-w-4xl text-4xl font-black tracking-tight sm:text-6xl">Offline services organized by country, scope, and local execution.</h1>
                    <p className="mt-5 max-w-2xl text-white/65">Select a supported country, choose the category, submit the brief, and track the order from your dashboard.</p>
                </div>

                <div className="mt-10 grid gap-5 md:grid-cols-3">
                    {supportedCountries.map((country) => (
                        <Link key={country} href={`/offline-services?country=${country}`} className="group rounded-[2rem] border border-border/60 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-xl dark:bg-[#1D2027]">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-corporate-green/10 text-corporate-green">
                                <MapPin className="h-6 w-6" />
                            </div>
                            <h2 className="mt-5 text-2xl font-black">{country}</h2>
                            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Available for offline services, field coordination, installation requests, trade support, and operational scheduling.</p>
                            <div className="mt-5 inline-flex items-center gap-2 text-sm font-black text-corporate-green">
                                View services <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                            </div>
                        </Link>
                    ))}
                </div>

                <div className="mt-12 rounded-[2rem] border border-border/60 bg-white p-6 shadow-sm dark:bg-[#1D2027]">
                    <h2 className="text-2xl font-black">Offline categories</h2>
                    <div className="mt-5 flex flex-wrap gap-3">
                        {offlineCategories.map((category) => (
                            <span key={category} className="rounded-full bg-muted px-4 py-2 text-sm font-bold">{category}</span>
                        ))}
                    </div>
                </div>
            </section>
        </main>
    );
}
