"use client";
import React from "react";
import Link from "next/link";
import { Bell, Check } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSafeRelativePath } from "@/lib/validation/shared";
import { useRealtimeRefresh } from "@/lib/realtime/use-realtime-refresh";
import { useLanguage } from "@/i18n/language-context";
import { dashboardPageText } from "@/i18n/dashboard-pages";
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
  const [error, setError] = React.useState<"" | "load" | "update">("");
  const { language } = useLanguage();
  const copy = dashboardPageText[language].notifications;
  const [userId, setUserId] = React.useState(""),
    [revision, setRevision] = React.useState(0);
  useRealtimeRefresh(
    "client-notifications",
    [{ table: "notifications", filter: `user_id=eq.${userId}` }],
    async () => {
      setRevision((v) => v + 1);
    },
    Boolean(userId),
  );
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
      if (active) setUserId(user.id);
      const { data, error: failure } = await supabase
        .from("notifications")
        .select("id,title,body,href,read,created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(100);
      if (active) {
        setItems(data ?? []);
        setError(failure ? "load" : "");
        setLoading(false);
      }
    }
    void load().catch(() => {
      if (active) {
        setError("load");
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [supabase, revision]);
  async function markRead(id: string) {
    try {
      const { error } = await supabase
        .from("notifications")
        .update({ read: true })
        .eq("id", id);
      if (error) setError("update");
      else
        setItems((previous) =>
          previous.map((item) =>
            item.id === id ? { ...item, read: true } : item,
          ),
        );
    } catch {
      setError("update");
    }
  }
  return (
    <div className="space-y-6">
      <h1 className="flex items-center gap-3 text-3xl font-bold">
        <Bell />
        {copy.title}
      </h1>
      {error && (
        <p role="alert" className="text-red-600">
          {error === "load" ? copy.loadError : copy.updateError}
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
                <bdi dir="auto">{item.title}</bdi>
              </Link>
              <p dir="auto" className="mt-2 text-sm text-muted-foreground">{item.body}</p>
              <time className="mt-2 block text-xs text-muted-foreground">
                {new Date(item.created_at).toLocaleString(language)}
              </time>
            </div>
            {!item.read && (
              <button
                className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border px-4 text-sm"
                onClick={() => markRead(item.id)}
              >
                <Check size={16} />
                {copy.markRead}
              </button>
            )}
          </article>
        ))
      ) : (
        <p className="py-10 text-center text-muted-foreground">
          {copy.empty}
        </p>
      )}
    </div>
  );
}
