"use client";
import React from "react";
import { Send, Check } from "lucide-react";
import { useLanguage } from "@/i18n/language-context";
import { portalText } from "@/i18n/portal";
type Ticket = {
  id: string;
  user_id: string;
  order_id: string | null;
  subject: string;
  description: string;
  reply: string;
  status: "open" | "pending" | "resolved" | "closed";
  priority: "low" | "normal" | "high" | "urgent";
  created_at: string;
};
const input =
  "min-h-11 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground";
export function SupportTickets({
  admin = false,
  orders = [],
}: {
  admin?: boolean;
  orders?: { id: string; title: string }[];
}) {
  const { language } = useLanguage();
  const t = portalText[language];
  const [tickets, setTickets] = React.useState<Ticket[]>([]);
  const [revision, setRevision] = React.useState(0);
  const [error, setError] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    let active = true;
    fetch(`/api/support-tickets?admin=${admin}`)
      .then(async (response) => {
        if (!response.ok) throw new Error("failed");
        return response.json();
      })
      .then((data) => {
        if (active) {
          setTickets(data.tickets ?? []);
          setError("");
        }
      })
      .catch(() => {
        if (active) setError(t.failed);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [revision, admin, t.failed]);
  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    try {
      const response = await fetch("/api/support-tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, order_id: values.order_id || null }),
      });
      if (!response.ok) throw new Error("failed");
      form.reset();
      setRevision(revision + 1);
    } catch {
      setError(t.failed);
    } finally {
      setBusy(false);
    }
  }
  async function reply(event: React.FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    setBusy(true);
    try {
      const values = Object.fromEntries(new FormData(event.currentTarget));
      const response = await fetch("/api/support-tickets", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, id }),
      });
      if (!response.ok) throw new Error("failed");
      setRevision(revision + 1);
    } catch {
      setError(t.failed);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-7">
      <h1 className="text-3xl font-bold">{t.support}</h1>
      {error && (
        <p role="alert" className="text-red-500">
          {error}
        </p>
      )}
      {!admin && (
        <form
          onSubmit={create}
          className="grid gap-4 border-y border-border py-6 sm:grid-cols-2"
        >
          <label className="grid gap-2 text-sm">
            {t.subject}
            <input
              name="subject"
              className={input}
              required
              minLength={3}
              maxLength={160}
            />
          </label>
          <label className="grid gap-2 text-sm">
            {t.order}
            <select name="order_id" className={input}>
              <option value="">{t.general}</option>
              {orders.map((order) => (
                <option key={order.id} value={order.id}>
                  {order.title}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-2 text-sm sm:col-span-2">
            {t.message}
            <textarea
              name="description"
              className={`${input} min-h-28`}
              required
              minLength={10}
              maxLength={5000}
            />
          </label>
          <label className="grid gap-2 text-sm">
            {t.priority}
            <select name="priority" defaultValue="normal" className={input}>
              {(["low", "normal", "high", "urgent"] as const).map((v) => (
                <option key={v} value={v}>
                  {t[v]}
                </option>
              ))}
            </select>
          </label>
          <button
            disabled={busy}
            className="flex min-h-11 items-center justify-center gap-2 self-end rounded-md bg-corporate-green px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
          >
            <Send size={16} />
            {t.create}
          </button>
        </form>
      )}
      {loading ? (
        <div className="h-32 animate-pulse rounded-md bg-muted" />
      ) : tickets.length ? (
        tickets.map((ticket) => (
          <article
            key={ticket.id}
            className="space-y-4 border-b border-border pb-6"
          >
            <div className="flex flex-wrap justify-between gap-3">
              <h2 className="text-lg font-semibold">{ticket.subject}</h2>
              <span className="text-sm text-muted-foreground">
                {t[ticket.status]} · {t[ticket.priority]}
              </span>
            </div>
            <p className="whitespace-pre-wrap text-sm leading-7">
              {ticket.description}
            </p>
            {ticket.reply && (
              <div className="border-s-2 border-corporate-green ps-4">
                <p className="text-xs font-semibold text-corporate-green">
                  {t.reply}
                </p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-7">
                  {ticket.reply}
                </p>
              </div>
            )}
            <time className="text-xs text-muted-foreground">
              {new Date(ticket.created_at).toLocaleString(language)}
            </time>
            {admin && (
              <form
                onSubmit={(e) => reply(e, ticket.id)}
                className="grid gap-3"
              >
                <label className="grid gap-2 text-sm">
                  {t.reply}
                  <textarea
                    className={input}
                    name="reply"
                    defaultValue={ticket.reply}
                    maxLength={5000}
                  />
                </label>
                <div className="flex gap-3">
                  <select
                    className={input}
                    aria-label={t.status}
                    name="status"
                    defaultValue={ticket.status}
                  >
                    {(["open", "pending", "resolved", "closed"] as const).map(
                      (v) => (
                        <option key={v} value={v}>
                          {t[v]}
                        </option>
                      ),
                    )}
                  </select>
                  <button
                    disabled={busy}
                    className="flex min-h-11 items-center gap-2 rounded-md bg-corporate-green px-4 text-sm font-semibold text-white"
                  >
                    <Check size={16} />
                    {t.save}
                  </button>
                </div>
              </form>
            )}
          </article>
        ))
      ) : (
        <p className="py-10 text-muted-foreground">{t.emptyTickets}</p>
      )}
    </div>
  );
}
