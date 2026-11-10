"use client";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createClient } from "@/lib/supabase/client";
import { useRealtimeRefresh } from "@/lib/realtime/use-realtime-refresh";
import { useLanguage } from "@/i18n/language-context";
import { operationsText, localizedOrderStatus } from "@/i18n/operations";
type Event = {
  id: string;
  to_status: string | null;
  event_type: string;
  note: string | null;
  created_at: string;
};
export function OrderHistory({ order }: { order: string }) {
  const supabase = useMemo(() => createClient(), []),
    { language } = useLanguage(),
    t = operationsText[language];
  const [events, setEvents] = useState<Event[]>([]),
    [page, setPage] = useState(1),
    [total, setTotal] = useState(0),
    [failed, setFailed] = useState(false);
  const version = useRef(0);
  const load = useCallback(async () => {
    const request = ++version.current;
    try {
      const { data, error, count } = await supabase
        .from("order_events")
        .select("id,to_status,event_type,note,created_at", { count: "exact" })
        .eq("order_id", order)
        .eq("visible_to_client", true)
        .order("created_at", { ascending: false })
        .order("id")
        .range((page - 1) * 25, page * 25 - 1);
      if (error) throw error;
      if (request === version.current) {
        setEvents((data ?? []).reverse());
        setTotal(count ?? 0);
        setFailed(false);
      }
    } catch {
      if (request === version.current) setFailed(true);
    }
  }, [order, page, supabase]);
  const invalidate = useCallback(() => {
    version.current++;
  }, []);
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) void load();
    });
    return () => {
      active = false;
      invalidate();
    };
  }, [load, invalidate]);
  const connection = useRealtimeRefresh(
    `history:${order}`,
    [{ table: "order_events", filter: `order_id=eq.${order}` }],
    load,
  );
  return (
    <section className="mt-6 border-t border-border pt-4">
      <div className="flex flex-wrap justify-between gap-2">
        <h3 className="font-semibold">{t.timeline}</h3>
        <span role="status" className="text-xs text-muted-foreground">
          {t[connection]}
        </span>
      </div>
      {failed ? (
        <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-300">
          {t.failed}
        </p>
      ) : (
        <ol className="mt-4 space-y-4 border-s border-border ps-4">
          {events.map((event) => (
            <li key={event.id}>
              <p className="text-sm font-semibold">
                {event.to_status
                  ? localizedOrderStatus(event.to_status, language)
                  : event.event_type}
              </p>
              <time
                dateTime={event.created_at}
                className="text-xs text-muted-foreground"
              >
                {new Date(event.created_at).toLocaleString(language)}
              </time>
              {event.note && (
                <p className="mt-1 break-words text-sm text-muted-foreground">
                  {event.note}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
      <div className="mt-3 flex flex-wrap gap-3">
        <button
          disabled={page === 1}
          onClick={() => setPage(page - 1)}
          className="min-h-11 text-sm text-corporate-green disabled:opacity-40"
        >
          {t.next}
        </button>
        <button
          disabled={page * 25 >= total}
          onClick={() => setPage(page + 1)}
          className="min-h-11 text-sm text-corporate-green disabled:opacity-40"
        >
          {t.older}
        </button>
      </div>
    </section>
  );
}
