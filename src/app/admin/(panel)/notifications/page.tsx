import { AdminSimplePage } from "@/components/admin/admin-simple-page";
import { createClient } from "@/lib/supabase/server";
import { Bell } from "lucide-react";
import Link from "next/link";
import { isSafeRelativePath } from "@/lib/validation/shared";
import { assertQuerySucceeded } from "@/lib/server/query";
import { cookies } from "next/headers";
import { LANGUAGE_COOKIE, languageFromCookie } from "@/i18n/locale";
import { adminPageText } from "@/i18n/admin-pages";

export default async function AdminNotificationsPage() {
  const cookieStore = await cookies();
  const language = languageFromCookie(cookieStore.get(LANGUAGE_COOKIE)?.value);
  const t = adminPageText[language];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notifications")
    .select("id, type, title, body, href, read, created_at")
    .eq("audience", "admin")
    .order("created_at", { ascending: false })
    .limit(50);
  assertQuerySucceeded(error, "admin.notifications");

  return (
    <AdminSimplePage
      eyebrow="Notifications"
      title="Review platform alerts."
      description="New orders, contact submissions, payment updates, and client activity appear here."
      icon={<Bell className="h-7 w-7" />}
    >
      <div className="space-y-3">
        {(data ?? []).map((item) => (
          <article key={item.id} className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 text-white">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.18em] text-emerald-300">{item.type}</p>
                <h2 className="mt-2 text-lg font-black"><Link href={isSafeRelativePath(item.href, "/admin")} className="underline-offset-4 hover:underline">{item.title}</Link></h2>
                {item.body ? <p className="mt-2 text-sm text-white/58">{item.body}</p> : null}
              </div>
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-white/65">
                {item.read ? t.notificationRead : t.notificationUnread}
              </span>
            </div>
          </article>
        ))}
        {data?.length ? null : (
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center text-white/60">
            {t.notificationsEmpty}
          </div>
        )}
      </div>
    </AdminSimplePage>
  );
}
