import { Headphones, MessageSquare, PackageSearch, ShieldCheck } from "lucide-react";
import Link from "next/link";

export const metadata = {
    title: "Support | Comipro",
    description: "Comipro support for orders, service inquiries, billing, and account help.",
};

export default function SupportPage() {
    return (
        <main className="min-h-screen bg-background pt-24 pb-24">
            <section className="mx-auto max-w-6xl px-4 sm:px-6">
                <div className="rounded-[2rem] border border-border/60 bg-[#101318] p-8 text-white shadow-2xl sm:p-12">
                    <Headphones className="h-12 w-12 text-emerald-300" />
                    <h1 className="mt-5 max-w-4xl text-4xl font-black tracking-tight sm:text-6xl">Support for orders, service inquiries, and platform help.</h1>
                    <p className="mt-5 max-w-2xl text-white/65">Logged-in users can use the dashboard messages area for order-related support and file links.</p>
                    <Link href="/dashboard/messages" className="mt-6 inline-flex rounded-full bg-white px-6 py-3 font-black text-black">Open messages</Link>
                </div>

                <div className="mt-8 grid gap-5 md:grid-cols-3">
                    {[
                        { icon: <PackageSearch className="h-6 w-6" />, title: "Order support", text: "Questions about status, payment proof, or delivery." },
                        { icon: <MessageSquare className="h-6 w-6" />, title: "Service inquiry", text: "Ask about scope before placing an order." },
                        { icon: <ShieldCheck className="h-6 w-6" />, title: "Account help", text: "Profile, password, billing, and security support." },
                    ].map((item) => (
                        <div key={item.title} className="rounded-3xl border border-border/60 bg-white p-6 shadow-sm dark:bg-[#1D2027]">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-corporate-green/10 text-corporate-green">{item.icon}</div>
                            <h2 className="mt-5 text-xl font-black">{item.title}</h2>
                            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.text}</p>
                        </div>
                    ))}
                </div>
            </section>
        </main>
    );
}
