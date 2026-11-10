import { requireUserPage } from "@/lib/auth/server";
import { getPublicServices } from "@/lib/services/dynamic";
import { SavedServices } from "@/components/dashboard/saved-services";
import { cookies } from "next/headers";
import { LANGUAGE_COOKIE, languageFromCookie } from "@/i18n/locale";
import { dashboardPageText } from "@/i18n/dashboard-pages";
export default async function SavedPage() {
  const cookieStore = await cookies();
  const language = languageFromCookie(cookieStore.get(LANGUAGE_COOKIE)?.value);
  const { user, supabase } = await requireUserPage();
  const { data, error } = await supabase
    .from("saved_services")
    .select("service_slug")
    .eq("user_id", user!.id)
    .order("created_at", { ascending: false });
  if (error)
    return <p role="alert">{dashboardPageText[language].serviceManagement.savedUnavailable}</p>;
  const catalog = await getPublicServices();
  return (
    <SavedServices
      items={(data ?? []).map((row) => {
        const service = catalog.find((s) => s.slug === row.service_slug);
        return {
          slug: row.service_slug,
          title: service?.title ?? row.service_slug,
          available: !!service,
          href: service?.externalUrl ?? `/services/${row.service_slug}`,
        };
      })}
    />
  );
}
