"use client";
import React from "react";
import { Search, RefreshCw, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { useLanguage } from "@/i18n/language-context";
import { useRealtimeRefresh } from "@/lib/realtime/use-realtime-refresh";
const states = ["new", "reviewing", "replied", "closed"] as const;
type Contact = { id: string; name: string; email: string; phone: string | null; country: string | null; company: string | null; inquiry_type: string | null; subject: string; message: string; status: (typeof states)[number]; created_at: string };
const copy = {
  en: { title: "Website contact messages", search: "Search contact messages", all: "All statuses", empty: "No contact messages match these filters.", error: "Contact messages could not be loaded. Please retry.", refresh: "Refresh", previous: "Previous", next: "Next", new: "New", reviewing: "Reviewing", replied: "Replied", closed: "Closed" },
  fr: { title: "Messages du formulaire de contact", search: "Rechercher un message", all: "Tous les statuts", empty: "Aucun message ne correspond aux filtres.", error: "Impossible de charger les messages. Réessayez.", refresh: "Actualiser", previous: "Précédent", next: "Suivant", new: "Nouveau", reviewing: "En cours", replied: "Répondu", closed: "Fermé" },
  ar: { title: "رسائل نموذج التواصل", search: "البحث في الرسائل", all: "كل الحالات", empty: "لا توجد رسائل مطابقة.", error: "تعذر تحميل الرسائل. أعد المحاولة.", refresh: "تحديث", previous: "السابق", next: "التالي", new: "جديد", reviewing: "قيد المراجعة", replied: "تم الرد", closed: "مغلق" },
};
export function ContactInbox() {
  const { language } = useLanguage();
  const t = copy[language];
  const [items, setItems] = React.useState<Contact[]>([]);
  const [page, setPage] = React.useState(1);
  const [total, setTotal] = React.useState(0);
  const [filters, setFilters] = React.useState({ search: "", status: "" });
  const [revision, refresh] = React.useReducer((v) => v + 1, 0);
  const [busy, setBusy] = React.useState(true);
  const [error, setError] = React.useState("");
  const [saving, setSaving] = React.useState("");
  useRealtimeRefresh("admin-contact-inbox", [{ table: "contact_submissions" }], async () => refresh());
  React.useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(page), ...filters });
    if (!filters.status) params.delete("status");
    fetch(`/api/admin/contacts?${params}`, { cache: "no-store", signal: controller.signal }).then(async (response) => {
      const body = await response.json();
      if (!response.ok) throw Error(body.error);
      if (!controller.signal.aborted) { setItems(body.items); setTotal(body.total); setError(""); }
    }).catch((e) => { if (!controller.signal.aborted) { setError(e.message || t.error); setItems([]); } })
      .finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [filters, page, revision, t.error]);
  async function change(item: Contact, status: Contact["status"]) {
    if (saving) return;
    setSaving(item.id);
    try {
      const response = await fetch("/api/admin/contacts", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: item.id, expected: item.status, status }) });
      if (!response.ok) throw Error((await response.json()).error);
      refresh();
    } catch (e) { setError(e instanceof Error ? e.message : t.error); }
    finally { setSaving(""); }
  }
  return <section id="contact-inbox" className="scroll-mt-24 space-y-5 border-t border-white/10 pt-8">
    <h2 className="text-2xl font-bold">{t.title}</h2>
    <form className="flex flex-wrap gap-3" onSubmit={(e) => { e.preventDefault(); const data = new FormData(e.currentTarget); setBusy(true); setPage(1); setFilters({ search: String(data.get("search") || ""), status: String(data.get("status") || "") }); }}>
      <input name="search" maxLength={100} aria-label={t.search} placeholder={t.search} className="min-w-0 flex-1 basis-64 rounded-md border border-white/15 bg-black/20 px-3 py-3 text-sm"/>
      <select name="status" aria-label={t.all} className="rounded-md border border-white/15 bg-[#171a20] px-3 text-sm"><option value="">{t.all}</option>{states.map((state) => <option key={state} value={state}>{t[state]}</option>)}</select>
      <button className="r-icon" aria-label={t.search}><Search size={18}/></button><button type="button" className="r-icon" title={t.refresh} aria-label={t.refresh} onClick={() => { setBusy(true); refresh(); }}><RefreshCw size={18}/></button>
    </form>
    {error ? <p role="alert" className="border border-red-400/30 p-4 text-red-200">{error}</p> : busy ? <p role="status" className="flex justify-center p-8"><Loader2 className="animate-spin"/></p> : !items.length ? <p className="py-10 text-white/60">{t.empty}</p> : <div className="divide-y divide-white/10 border-y border-white/10">{items.map((item) => <details key={item.id} className="py-4">
      <summary className="cursor-pointer break-words font-semibold">{item.subject}<span className="ms-3 text-xs font-normal text-emerald-300">{t[item.status]}</span><span className="mt-2 block text-sm font-normal text-white/60">{item.name} · {new Date(item.created_at).toLocaleString(language, { timeZone: "Africa/Casablanca" })}</span></summary>
      <div className="space-y-4 pt-5 text-sm"><p className="break-words whitespace-pre-wrap leading-relaxed">{item.message}</p><p className="break-all text-white/65"><a href={`mailto:${item.email}`} className="underline">{item.email}</a>{item.phone && <> · <a href={`tel:${item.phone}`} className="underline">{item.phone}</a></>}</p><p className="text-white/60">{[item.company, item.country, item.inquiry_type].filter(Boolean).join(" · ")}</p><select aria-label={`${item.subject}: status`} value={item.status} disabled={!!saving} onChange={(e) => void change(item, e.target.value as Contact["status"])} className="h-11 rounded-md border border-white/15 bg-[#171a20] px-3">{states.map((state) => <option key={state} value={state}>{t[state]}</option>)}</select></div>
    </details>)}</div>}
    {!error && <div className="flex items-center justify-between gap-3 text-sm"><p>{total} · {page} / {Math.max(1, Math.ceil(total / 25))}</p><div className="flex gap-2"><button className="r-icon" title={t.previous} aria-label={t.previous} disabled={busy || page === 1} onClick={() => { setBusy(true); setPage(page - 1); }}><ChevronLeft size={18}/></button><button className="r-icon" title={t.next} aria-label={t.next} disabled={busy || page * 25 >= total} onClick={() => { setBusy(true); setPage(page + 1); }}><ChevronRight size={18}/></button></div></div>}
  </section>;
}
