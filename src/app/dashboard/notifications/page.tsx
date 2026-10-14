"use client";
import React from "react";
import Link from "next/link";
import { Bell, Check } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSafeRelativePath } from "@/lib/validation/shared";
type Notification = {
  id: string;
  title: string;
  body: string | null;
  href: string | null;
  read: boolean;
  created_at: string;
};
export default function NotificationsPage() {
  const supabase = React.useMemo(() => createClient(), []);
  const [items, setItems] = React.useState<Notification[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  React.useEffect(() => {
    let active = true;
    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        if (active) setLoading(false);
        return;
      }
      const { data, error: failure } = await supabase
        .from("notifications")
        .select("id,title,body,href,read,created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(100);
      if (active) {
        setItems(data ?? []);
        setError(failure ? "Could not load notifications." : "");
        setLoading(false);
      }
    }
    void load();
    const channel = supabase
      .channel("client-notifications")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications" },
        () => void load(),
      )
      .subscribe();
    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [supabase]);
  async function markRead(id: string) {
    const { error } = await supabase
      .from("notifications")
      .update({ read: true })
      .eq("id", id);
    if (error) setError("Could not update this notification.");
    else
      setItems((previous) =>
        previous.map((item) =>
          item.id === id ? { ...item, read: true } : item,
        ),
      );
  }
  return (
    <div className="space-y-6">
      <h1 className="flex items-center gap-3 text-3xl font-bold">
        <Bell />
        Notifications
      </h1>
      {error && (
        <p role="alert" className="text-red-600">
          {error}
        </p>
      )}
      {loading ? (
        <div className="h-32 animate-pulse rounded-md bg-muted" />
      ) : items.length ? (
        items.map((item) => (
          <article
            className="flex flex-wrap justify-between gap-4 border-b border-border py-5"
            key={item.id}
          >
            <div>
              <Link
                className="font-semibold hover:underline"
                href={isSafeRelativePath(item.href, "/dashboard/orders")}
              >
                {item.title}
              </Link>
              <p className="mt-2 text-sm text-muted-foreground">{item.body}</p>
              <time className="mt-2 block text-xs text-muted-foreground">
                {new Date(item.created_at).toLocaleString()}
              </time>
            </div>
            {!item.read && (
              <button
                className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border px-4 text-sm"
                onClick={() => markRead(item.id)}
              >
                <Check size={16} />
                Mark as read
              </button>
            )}
          </article>
        ))
      ) : (
        <p className="py-10 text-center text-muted-foreground">
          No notifications yet.
        </p>
      )}
    </div>
  );
}
