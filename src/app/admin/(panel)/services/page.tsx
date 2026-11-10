import { AdminServicesManager } from "@/components/admin/admin-services-manager";
import { AdminSimplePage } from "@/components/admin/admin-simple-page";
import { createClient } from "@/lib/supabase/server";
import { Wrench } from "lucide-react";
import { assertQuerySucceeded } from "@/lib/server/query";

type AdminServiceRow = {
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

export default async function AdminServicesPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("service_catalog")
    .select("id, slug, title, service_type, category, description, enabled, featured, countries, price_from")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });
  assertQuerySucceeded(error, "admin.services");

  return (
    <AdminSimplePage
      eyebrow="Service Catalog"
      title="Create and manage marketplace services dynamically."
      description="Admins can publish online, offline, and rental services with country restrictions, pricing, images, and marketplace visibility."
      icon={<Wrench className="h-7 w-7" />}
    >
      <AdminServicesManager initialServices={(data ?? []) as AdminServiceRow[]} />
    </AdminSimplePage>
  );
}
