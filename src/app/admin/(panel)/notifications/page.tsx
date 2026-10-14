import { AdminSimplePage } from "@/components/admin/admin-simple-page";
import { createClient } from "@/lib/supabase/server";
import { Bell } from "lucide-react";

export default async function AdminNotificationsPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("notifications")
    .select("id, type, title, body, href, read, created_at")
    .eq("audience", "admin")
    .order("created_at", { ascending: false })
    .limit(50);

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
                <h2 className="mt-2 text-lg font-black">{item.title}</h2>
                {item.body ? <p className="mt-2 text-sm text-white/58">{item.body}</p> : null}
              </div>
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-white/65">
                {item.read ? "Read" : "Unread"}
              </span>
            </div>
          </article>
        ))}
        {data?.length ? null : (
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center text-white/60">
            No admin notifications yet.
          </div>
        )}
      </div>
    </AdminSimplePage>
  );
}
