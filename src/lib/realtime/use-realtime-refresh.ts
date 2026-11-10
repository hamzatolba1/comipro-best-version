"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { createClient, isAuthConfigured } from "@/lib/supabase/client";

type Watch = { table: string; filter?: string };
export function useRealtimeRefresh(
  key: string,
  watches: Watch[],
  refresh: () => Promise<unknown>,
  enabled = true,
) {
  const supabase = useMemo(() => createClient(), []);
  const callback = useRef(refresh);
  const [connection, setConnection] = useState<
    "connecting" | "connected" | "offline"
  >("connecting");
  const specification = JSON.stringify(watches);
  useEffect(() => {
    callback.current = refresh;
  }, [refresh]);
  useEffect(() => {
    if (!enabled || !isAuthConfigured()) return;
    let active = true;
    let debounce: ReturnType<typeof setTimeout> | undefined;
    const reload = () => {
      clearTimeout(debounce);
      debounce = setTimeout(() => {
        if (active) void callback.current().catch(() => {});
      }, 100);
    };
    const channel = supabase.channel(`${key}:${crypto.randomUUID()}`);
    // Never subscribe to DELETE payloads: they cannot be checked against row SELECT policies.
    for (const watch of JSON.parse(specification) as Watch[]) {
      for (const event of ["INSERT", "UPDATE"] as const) {
        channel.on(
          "postgres_changes",
          { event, schema: "public", ...watch },
          reload,
        );
      }
    }
    channel.subscribe((status) => {
      if (!active) return;
      setConnection(status === "SUBSCRIBED" ? "connected" : "offline");
      reload();
    });
    const visibleReload = () => {
      if (document.visibilityState === "visible") reload();
    };
    const offline = () => setConnection("offline");
    window.addEventListener("online", reload);
    window.addEventListener("offline", offline);
    window.addEventListener("focus", visibleReload);
    document.addEventListener("visibilitychange", visibleReload);
    // Authoritative catch-up also covers missing publication or silently missed events.
    const interval = setInterval(visibleReload, 30_000);
    return () => {
      active = false;
      clearTimeout(debounce);
      clearInterval(interval);
      window.removeEventListener("online", reload);
      window.removeEventListener("offline", offline);
      window.removeEventListener("focus", visibleReload);
      document.removeEventListener("visibilitychange", visibleReload);
      void supabase.removeChannel(channel);
    };
  }, [enabled, key, specification, supabase]);
  return connection;
}
