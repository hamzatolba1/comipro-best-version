import { ContactForm } from "@/components/contact/contact-form";
import { ArrowRight, Mail, MessageSquare, Phone } from "lucide-react";
import Link from "next/link";

export const metadata = {
  title: "Contact | Comipro",
  description: "Contact Comipro for service requests, support, and international business coordination.",
};

export default function ContactPage() {
  return (
    <main className="min-h-screen bg-background pt-24 pb-24">
      <section className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="rounded-[2rem] border border-border/60 bg-[#101318] p-8 text-white shadow-2xl sm:p-12">
          <p className="text-sm font-bold uppercase tracking-wider text-emerald-300">Contact</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-6xl">Talk to Comipro about your next service request.</h1>
          <p className="mt-5 max-w-2xl text-white/65">For faster processing, choose a service and create an order. For general questions, use the contact form or support center.</p>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
          <ContactForm />
          <aside className="space-y-4">
            <div className="rounded-[2rem] border border-border/60 bg-white p-6 shadow-sm dark:bg-[#1D2027]">
              <h2 className="text-xl font-black">Contact channels</h2>
              <dl className="mt-5 space-y-4 text-sm">
                <div>
                  <dt className="font-bold text-muted-foreground">Support</dt>
                  <dd className="mt-1 font-semibold">Use the support center for active orders and tickets.</dd>
                </div>
                <div>
                  <dt className="font-bold text-muted-foreground">Working countries</dt>
                  <dd className="mt-1 font-semibold">Morocco, France, Mauritania. Online services are global.</dd>
                </div>
                <div>
                  <dt className="font-bold text-muted-foreground">Response</dt>
                  <dd className="mt-1 font-semibold">The team reviews new inquiries from the admin panel.</dd>
                </div>
              </dl>
            </div>
          </aside>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {[
            { icon: <MessageSquare className="h-6 w-6" />, title: "Support center", text: "Open a support conversation.", href: "/support" },
            { icon: <Mail className="h-6 w-6" />, title: "Service request", text: "Browse services and submit a brief.", href: "/services" },
            { icon: <Phone className="h-6 w-6" />, title: "Dashboard", text: "Track orders and messages.", href: "/dashboard" },
          ].map((item) => (
            <Link key={item.title} href={item.href} className="group rounded-3xl border border-border/60 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-xl dark:bg-[#1D2027]">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-corporate-green/10 text-corporate-green">{item.icon}</div>
              <h2 className="mt-5 text-xl font-black">{item.title}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{item.text}</p>
              <div className="mt-5 inline-flex items-center gap-2 text-sm font-black text-corporate-green">Continue <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
