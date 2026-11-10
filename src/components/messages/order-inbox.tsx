"use client";
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Loader2,
  RefreshCw,
  Send,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useLanguage } from "@/i18n/language-context";
import { operationsText, localizedOrderStatus } from "@/i18n/operations";
import { useRealtimeRefresh } from "@/lib/realtime/use-realtime-refresh";
import { mergeMessages, type ConversationMessage } from "@/lib/messages";
import { safeWebUrl } from "@/lib/validation/requests";
import { useAuth } from "@/components/auth-provider";
type Thread = {
  id: string;
  service_title: string;
  order_reference: string;
  user_id: string;
  status: string;
  unread: number;
};
async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, { cache: "no-store", ...options });
  if (!response.ok) throw new Error("request_failed");
  return response.json();
}
export function OrderInbox({ admin = false }: { admin?: boolean }) {
  const { user, loading } = useAuth();
  const { language } = useLanguage();
  const t = operationsText[language];
  if (loading) return <p role="status">{t.loading}</p>;
  if (!user)
    return <Link href={admin ? "/admin/login" : "/login"}>{t.account}</Link>;
  return <InboxWorkspace key={user.id} admin={admin} />;
}
function InboxWorkspace({ admin = false }: { admin?: boolean }) {
  const { language } = useLanguage();
  const t = operationsText[language];
  const [threads, setThreads] = useState<Thread[]>([]);
  const [page, setPage] = useState(1),
    [total, setTotal] = useState(0),
    [search, setSearch] = useState("");
  const [selected, setSelected] = useState(""),
    [userId, setUserId] = useState("");
  const [messages, setMessages] = useState<ConversationMessage[]>([]),
    [hasOlder, setHasOlder] = useState(false);
  const [revision, setRevision] = useState(0),
    [busy, setBusy] = useState(true),
    [olderBusy, setOlderBusy] = useState(false);
  const [error, setError] = useState(false),
    [sendError, setSendError] = useState(false),
    [sending, setSending] = useState(false);
  const [text, setText] = useState(""),
    [file, setFile] = useState("");
  const [current, setCurrent] = useState<Thread | null>(null);
  const active = useRef(""),
    container = useRef<HTMLDivElement>(null),
    bottom = useRef(true);
  const retry = useRef<{ payload: string; key: string } | null>(null);
  const drafts = useRef(new Map<string, { text: string; file: string }>());
  const historyExpanded = useRef(false);
  const refresh = async () => {
    setRevision((value) => value + 1);
  };
  const connection = useRealtimeRefresh(
    `inbox:${admin}`,
    [
      { table: "orders", ...(admin ? {} : { filter: `user_id=eq.${userId}` }) },
      ...(admin
        ? [{ table: "messages" }]
        : [
            ...(selected
              ? [{ table: "messages", filter: `order_id=eq.${selected}` }]
              : []),
            { table: "notifications", filter: `user_id=eq.${userId}` },
          ]),
    ],
    refresh,
    Boolean(userId),
  );
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void request<{ items: Thread[]; total: number; userId: string }>(
        `/api/messages?${new URLSearchParams({ page: String(page), search })}`,
        { signal: controller.signal },
      )
        .then((body) => {
          setThreads(body.items);
          setTotal(body.total);
          setUserId(body.userId);
          setError(false);
          setSelected((value) => {
            if (value) return value;
            const requested = new URLSearchParams(window.location.search).get(
              "order",
            );
            const id =
              requested && /^[a-f0-9-]{36}$/i.test(requested)
                ? requested
                : (body.items[0]?.id ?? "");
            active.current = id;
            return id;
          });
        })
        .catch(() => {
          if (!controller.signal.aborted) setError(true);
        })
        .finally(() => {
          if (!controller.signal.aborted) setBusy(false);
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [page, search, revision]);
  useEffect(() => {
    if (!selected) return;
    const controller = new AbortController();
    void request<{
      order: Thread;
      messages: ConversationMessage[];
      hasOlder: boolean;
    }>(`/api/messages?order=${selected}`, { signal: controller.signal })
      .then((body) => {
        if (active.current !== selected) return;
        setCurrent(body.order);
        setMessages((previous) => mergeMessages(previous, body.messages));
        if (!historyExpanded.current) setHasOlder(body.hasOlder);
        const last = body.messages.at(-1);
        if (last && bottom.current && document.visibilityState === "visible")
          void request("/api/messages", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ order: selected, through: last.id }),
            signal: controller.signal,
          }).catch(() => {
            if (!controller.signal.aborted) setError(true);
          });
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [selected, revision]);
  useEffect(() => {
    if (bottom.current && container.current)
      container.current.scrollTop = container.current.scrollHeight;
  }, [messages]);
  const select = (id: string) => {
    if (sending || id === selected) return;
    drafts.current.set(selected, { text, file });
    const draft = drafts.current.get(id);
    setText(draft?.text ?? "");
    setFile(draft?.file ?? "");
    active.current = id;
    bottom.current = true;
    historyExpanded.current = false;
    setMessages([]);
    setCurrent(null);
    setHasOlder(false);
    setSendError(false);
    setSelected(id);
  };
  const older = async () => {
    const first = messages[0],
      id = selected;
    if (!first || olderBusy) return;
    setOlderBusy(true);
    const height = container.current?.scrollHeight ?? 0,
      top = container.current?.scrollTop ?? 0;
    bottom.current = false;
    historyExpanded.current = true;
    try {
      const body = await request<{
        messages: ConversationMessage[];
        hasOlder: boolean;
      }>(
        `/api/messages?${new URLSearchParams({ order: id, before: first.created_at, beforeId: first.id })}`,
      );
      if (active.current !== id) return;
      setMessages((previous) => mergeMessages(previous, body.messages));
      setHasOlder(body.hasOlder);
      requestAnimationFrame(() => {
        if (container.current && active.current === id)
          container.current.scrollTop =
            container.current.scrollHeight - height + top;
      });
    } catch {
      setError(true);
    } finally {
      setOlderBusy(false);
    }
  };
  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!current || sending) return;
    if (file && !safeWebUrl.safeParse(file).success) {
      setSendError(true);
      return;
    }
    const body = [text.trim(), file ? `File: ${file}` : ""]
      .filter(Boolean)
      .join("\n");
    if (!body || body.length > 5000) return;
    const payload = JSON.stringify({ order: selected, body });
    if (retry.current?.payload !== payload)
      retry.current = { payload, key: crypto.randomUUID() };
    setSending(true);
    setSendError(false);
    try {
      const result = await request<{ message: ConversationMessage }>(
        "/api/messages",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            order: selected,
            body,
            requestKey: retry.current.key,
          }),
        },
      );
      bottom.current = true;
      setMessages((previous) => mergeMessages(previous, [result.message]));
      setText("");
      setFile("");
      drafts.current.delete(selected);
      await refresh();
    } catch {
      setSendError(true);
    } finally {
      setSending(false);
    }
  };
  return (
    <div className="space-y-4 text-foreground">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t.inbox}</h1>
        <span role="status" className="text-xs text-muted-foreground">
          {t[connection]}
        </span>
        <button
          onClick={() => void refresh()}
          aria-label={t.retry}
          className="min-h-11 p-3"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
      </header>
      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-400/30 p-3 text-red-600 dark:text-red-300"
        >
          {t.failed}
        </p>
      )}
      <div className="grid overflow-hidden rounded-lg border border-border bg-background lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="min-w-0 border-b border-border lg:border-b-0 lg:border-e">
          <input
            aria-label={t.search}
            placeholder={t.search}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            className="m-3 h-11 w-[calc(100%-1.5rem)] rounded-md border border-border bg-background px-3"
          />
          <div className="max-h-64 overflow-y-auto lg:max-h-[60vh]">
            {busy ? (
              <Loader2
                aria-label={t.loading}
                className="m-5 h-5 w-5 animate-spin"
              />
            ) : !threads.length ? (
              <p className="p-4">{t.empty}</p>
            ) : (
              threads.map((thread) => (
                <button
                  key={thread.id}
                  disabled={sending}
                  aria-pressed={selected === thread.id}
                  onClick={() => select(thread.id)}
                  className={`block w-full border-b border-border p-4 text-start ${selected === thread.id ? "bg-corporate-green/10" : ""}`}
                >
                  <span className="block truncate font-semibold">
                    {thread.service_title}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {thread.order_reference}{" "}
                    {thread.unread ? `(${thread.unread})` : ""}
                  </span>
                </button>
              ))
            )}
          </div>
          <div className="flex items-center justify-between border-t border-border p-2">
            <button
              aria-label={t.previous}
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
              className="p-3 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs">
              {page} / {Math.max(1, Math.ceil(total / 25))}
            </span>
            <button
              aria-label={t.next}
              disabled={page * 25 >= total}
              onClick={() => setPage(page + 1)}
              className="p-3 disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </aside>
        <section className="flex min-w-0 flex-col">
          <div className="border-b border-border p-4">
            <h2 className="font-semibold">
              {current?.service_title ?? t.select}
            </h2>
            {current && (
              <p className="text-xs text-muted-foreground">
                {localizedOrderStatus(current.status, language)}{" "}
                {admin && (
                  <Link
                    href={`/admin/customers/${current.user_id}`}
                    className="ms-3 text-corporate-green"
                  >
                    {t.customer}
                  </Link>
                )}
              </p>
            )}
          </div>
          <div
            ref={container}
            onScroll={() => {
              const el = container.current;
              if (el)
                bottom.current =
                  el.scrollHeight - el.scrollTop - el.clientHeight < 80;
            }}
            className="h-[45vh] min-h-64 space-y-3 overflow-y-auto p-4"
            aria-label={t.conversations}
          >
            {hasOlder && (
              <button
                onClick={() => void older()}
                disabled={olderBusy}
                className="min-h-11 border border-border px-4 text-sm"
              >
                {t.older}
              </button>
            )}
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.sender_id === userId ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[88%] rounded-lg px-4 py-3 ${message.sender_id === userId ? "bg-corporate-green text-white" : "bg-muted"}`}
                >
                  <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                    {message.body}
                  </p>
                  <p className="mt-2 text-xs opacity-70">
                    <time dateTime={message.created_at}>
                      {new Date(message.created_at).toLocaleString(language)}
                    </time>
                    {message.sender_id === userId
                      ? ` · ${message.read ? t.read : t.sent}`
                      : ""}
                  </p>
                </div>
              </div>
            ))}
            {!messages.length && (
              <p className="text-sm text-muted-foreground">
                {selected && !current ? t.loading : t.empty}
              </p>
            )}
          </div>
          <form
            onSubmit={send}
            className="space-y-2 border-t border-border p-3"
          >
            {sendError && (
              <p
                role="alert"
                className="text-sm text-red-600 dark:text-red-300"
              >
                {t.sendFailed}
              </p>
            )}
            <input
              type="url"
              pattern="https://.*"
              aria-label={t.file}
              placeholder={t.file}
              maxLength={500}
              disabled={sending}
              value={file}
              onChange={(event) => setFile(event.target.value)}
              className="h-11 w-full rounded-md border border-border bg-background px-3 text-sm"
            />
            <div className="flex items-end gap-2">
              <textarea
                aria-label={t.message}
                maxLength={4400}
                rows={2}
                value={text}
                disabled={sending}
                onChange={(event) => setText(event.target.value)}
                className="min-w-0 flex-1 rounded-md border border-border bg-background p-3"
              />
              <button
                aria-label={t.send}
                disabled={!current || sending || (!text.trim() && !file)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-corporate-green text-white disabled:opacity-40"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
