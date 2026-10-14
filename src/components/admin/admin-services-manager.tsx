"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Loader2, PlusCircle, Sparkles } from "lucide-react";
import React from "react";
import { toast } from "sonner";

type AdminService = {
  id: string;
  slug: string;
  title: string;
  service_type: "online" | "offline" | "rental";
  category: string;
  description: string;
  enabled: boolean;
  featured: boolean;
  countries: string[] | null;
  price_from: string | null;
};

const blankForm = {
  title: "",
  slug: "",
  service_type: "online",
  category: "Digital Marketing",
  description: "",
  image_url: "",
  price_from: "Quote-based",
  delivery: "Custom timeline",
  countries: "Morocco\nFrance\nMauritania",
  features: "Discovery\nExecution\nDashboard tracking",
  benefits: "Premium workflow\nClear communication\nProfessional delivery",
  process: "Brief\nReview\nExecution\nDelivery",
  enabled: true,
  featured: false,
};

export function AdminServicesManager({ initialServices }: { initialServices: AdminService[] }) {
  const [services, setServices] = React.useState(initialServices);
  const [form, setForm] = React.useState(blankForm);
  const [saving, setSaving] = React.useState(false);

  const createService = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);

    const response = await fetch("/api/admin/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const body = await response.json();
    setSaving(false);

    if (!response.ok) {
      toast.error(body.error ?? "Could not create service.");
      return;
    }

    setServices((current) => [body.service, ...current]);
    setForm(blankForm);
    toast.success("Service created and visible in the marketplace.");
  };

  const toggleService = async (service: AdminService, key: "enabled" | "featured") => {
    const response = await fetch("/api/admin/services", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: service.id, [key]: !service[key] }),
    });
    const body = await response.json();

    if (!response.ok) {
      toast.error(body.error ?? "Could not update service.");
      return;
    }

    setServices((current) => current.map((item) => (item.id === service.id ? body.service : item)));
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[420px_1fr]">
      <form onSubmit={createService} className="h-fit rounded-[1.5rem] border border-white/10 bg-white/[0.04] p-5 text-white shadow-xl shadow-black/15">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-corporate-green">
            <PlusCircle className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-black">Create service</h2>
            <p className="text-xs text-white/45">Live in marketplace after save.</p>
          </div>
        </div>

        <div className="space-y-4">
          <input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required placeholder="Service title" className="h-11 w-full rounded-xl border border-white/10 bg-black/30 px-3 text-sm font-semibold outline-none" />
          <input value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} placeholder="Optional slug" className="h-11 w-full rounded-xl border border-white/10 bg-black/30 px-3 text-sm font-semibold outline-none" />
          <div className="grid grid-cols-2 gap-3">
            <select value={form.service_type} onChange={(event) => setForm({ ...form, service_type: event.target.value })} className="h-11 rounded-xl border border-white/10 bg-black/30 px-3 text-sm font-semibold outline-none">
              <option className="bg-[#111214]" value="online">Online</option>
              <option className="bg-[#111214]" value="offline">Offline</option>
              <option className="bg-[#111214]" value="rental">Rental</option>
            </select>
            <input value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} required placeholder="Category" className="h-11 rounded-xl border border-white/10 bg-black/30 px-3 text-sm font-semibold outline-none" />
          </div>
          <textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} required rows={4} placeholder="Service description" className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-sm font-semibold outline-none" />
          <input value={form.image_url} onChange={(event) => setForm({ ...form, image_url: event.target.value })} placeholder="Image URL" className="h-11 w-full rounded-xl border border-white/10 bg-black/30 px-3 text-sm font-semibold outline-none" />
          <div className="grid grid-cols-2 gap-3">
            <input value={form.price_from} onChange={(event) => setForm({ ...form, price_from: event.target.value })} placeholder="Price from" className="h-11 rounded-xl border border-white/10 bg-black/30 px-3 text-sm font-semibold outline-none" />
            <input value={form.delivery} onChange={(event) => setForm({ ...form, delivery: event.target.value })} placeholder="Delivery" className="h-11 rounded-xl border border-white/10 bg-black/30 px-3 text-sm font-semibold outline-none" />
          </div>
          {form.service_type === "offline" ? (
            <textarea value={form.countries} onChange={(event) => setForm({ ...form, countries: event.target.value })} rows={3} placeholder="Countries, one per line" className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-sm font-semibold outline-none" />
          ) : null}
          <textarea value={form.features} onChange={(event) => setForm({ ...form, features: event.target.value })} rows={3} placeholder="Features, one per line" className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-sm font-semibold outline-none" />
        </div>

        <Button type="submit" className="mt-5 w-full" disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          Publish service
        </Button>
      </form>

      <div className="space-y-4">
        {services.length === 0 ? (
          <Card className="border-white/10 bg-white/[0.04] text-white">
            <CardBody>
              <p className="text-sm text-white/60">No dynamic services yet. The public marketplace is using the built-in catalog fallback.</p>
            </CardBody>
          </Card>
        ) : (
          services.map((service) => (
            <article key={service.id} className="rounded-[1.5rem] border border-white/10 bg-white/[0.04] p-5 text-white">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div>
                  <div className="flex flex-wrap gap-2">
                    <Badge className="border-emerald-400/20 bg-emerald-400/10 text-emerald-300">{service.service_type}</Badge>
                    <Badge className="border-white/10 bg-white/10 text-white/60">{service.category}</Badge>
                    {service.featured ? <Badge className="border-yellow-400/20 bg-yellow-400/10 text-yellow-200">Featured</Badge> : null}
                  </div>
                  <h2 className="mt-3 text-xl font-black">{service.title}</h2>
                  <p className="mt-1 text-xs text-white/45">/{service.slug} / {service.price_from ?? "Quote-based"}</p>
                  <p className="mt-3 line-clamp-2 text-sm text-white/60">{service.description}</p>
                </div>
                <div className="flex gap-2">
                  <Button type="button" variant={service.enabled ? "primary" : "secondary"} onClick={() => toggleService(service, "enabled")}>
                    {service.enabled ? "Enabled" : "Disabled"}
                  </Button>
                  <Button type="button" variant="secondary" onClick={() => toggleService(service, "featured")}>
                    {service.featured ? "Unfeature" : "Feature"}
                  </Button>
                </div>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
