"use client";
import React from "react";
import { ChevronLeft, ChevronRight, LoaderCircle, Mail, RefreshCw, RotateCcw, Search } from "lucide-react";
import { useLanguage } from "@/i18n/language-context";
import { emailDeliveryStatuses, emailJobStatuses, type emailConfiguration, type EmailQueueItem } from "@/lib/recruitment/email-domain";

const copy = {
  en: {
    title: "Outgoing account emails", search: "Search by message, account or application UUID", all: "All processing states", delivery: "All delivery states", searchButton: "Search", refresh: "Refresh", process: "Process due emails", retry: "Queue another attempt", previous: "Previous", next: "Next", pagination: (total: number, page: number, pages: number) => `${total} emails · Page ${page} of ${pages}`, empty: "No emails match these filters.", loading: "Loading email queue…", missing: "Missing server configuration", invalid: "Invalid server configuration", tracking: "Delivery tracking is not configured: RESEND_WEBHOOK_SECRET.", authMail: "Email verification and password recovery are managed separately by Supabase Auth.", attempt: "Attempts", stop: "Automatic retries stopped", accepted: "Accepted by provider", failures: "Failed attempts", queued: "Another attempt is queued. Process due emails to send it.", error: "The email queue could not be loaded. Please retry.", denied: "You do not have permission to manage outgoing emails.", conflict: "This message cannot be retried. Refresh its status.", setup: "Complete the server email configuration before sending.", queueUnavailable: "Email storage is unavailable. Verify the database migrations and retry.", reference: "Reference", account: "Account", application: "Application", nextAttempt: "Next attempt", diagnostics: "Diagnostic code",
    states: { pending: "Pending", processing: "Processing", sent: "Provider accepted", failed: "Failed" },
    deliveries: { pending: "Not submitted", accepted: "Provider accepted", sent: "Delivery in progress", delayed: "Delivery delayed", delivered: "Delivered to mail server", bounced: "Bounced", complained: "Reported as spam", failed: "Delivery failed", cancelled: "Cancelled", unknown: "Delivery unconfirmed" },
    kinds: { registration: "Membership registration", approved: "Membership activated", application_received: "Application received", application_review: "Application update" },
  },
  fr: {
    title: "E-mails de compte sortants", search: "Rechercher l'UUID du message, du compte ou de la demande", all: "Tous les traitements", delivery: "Toutes les livraisons", searchButton: "Rechercher", refresh: "Actualiser", process: "Traiter les e-mails en attente", retry: "Programmer une nouvelle tentative", previous: "Précédent", next: "Suivant", pagination: (total: number, page: number, pages: number) => `${total} e-mails · Page ${page} sur ${pages}`, empty: "Aucun e-mail ne correspond à ces filtres.", loading: "Chargement des e-mails…", missing: "Configuration serveur manquante", invalid: "Configuration serveur invalide", tracking: "Le suivi de livraison n'est pas configuré : RESEND_WEBHOOK_SECRET.", authMail: "La confirmation d'adresse et la récupération du mot de passe sont gérées séparément par Supabase Auth.", attempt: "Tentatives", stop: "Nouvelles tentatives automatiques arrêtées", accepted: "Acceptés par le prestataire", failures: "Tentatives échouées", queued: "Une tentative est programmée. Lancez le traitement des e-mails en attente.", error: "Impossible de charger les e-mails. Réessayez.", denied: "Vous n'avez pas l'autorisation de gérer les e-mails sortants.", conflict: "Cet e-mail ne peut pas être relancé. Actualisez son statut.", setup: "Complétez la configuration serveur des e-mails avant l'envoi.", queueUnavailable: "Le stockage des e-mails est indisponible. Vérifiez les migrations de la base puis réessayez.", reference: "Référence", account: "Compte", application: "Demande", nextAttempt: "Prochaine tentative", diagnostics: "Code de diagnostic",
    states: { pending: "En attente", processing: "En traitement", sent: "Accepté par le prestataire", failed: "Échec" },
    deliveries: { pending: "Non soumis", accepted: "Accepté par le prestataire", sent: "Acheminement en cours", delayed: "Livraison retardée", delivered: "Livré au serveur destinataire", bounced: "Rejeté par le destinataire", complained: "Signalé comme indésirable", failed: "Échec de livraison", cancelled: "Annulé", unknown: "Livraison non confirmée" },
    kinds: { registration: "Inscription membre", approved: "Activation membre", application_received: "Demande reçue", application_review: "Mise à jour de la demande" },
  },
  ar: {
    title: "رسائل الحسابات الصادرة", search: "البحث بمعرف الرسالة أو الحساب أو الطلب UUID", all: "كل حالات المعالجة", delivery: "كل حالات التسليم", searchButton: "بحث", refresh: "تحديث", process: "معالجة الرسائل المستحقة", retry: "جدولة محاولة جديدة", previous: "السابق", next: "التالي", pagination: (total: number, page: number, pages: number) => `${total} رسالة · الصفحة ${page} من ${pages}`, empty: "لا توجد رسائل مطابقة للفلاتر.", loading: "جار تحميل الرسائل…", missing: "إعدادات خادم ناقصة", invalid: "إعدادات خادم غير صالحة", tracking: "تتبع التسليم غير مهيأ: RESEND_WEBHOOK_SECRET.", authMail: "تأكيد البريد واستعادة كلمة المرور تتم إدارتهما بشكل منفصل عبر Supabase Auth.", attempt: "المحاولات", stop: "توقفت المحاولات التلقائية", accepted: "قبلها مزود البريد", failures: "محاولات فاشلة", queued: "تمت جدولة المحاولة. شغّل معالجة الرسائل المستحقة لإرسالها.", error: "تعذر تحميل الرسائل. أعد المحاولة.", denied: "ليست لديك صلاحية إدارة الرسائل الصادرة.", conflict: "لا يمكن إعادة محاولة هذه الرسالة. حدّث حالتها.", setup: "أكمل إعدادات خادم البريد قبل الإرسال.", queueUnavailable: "تخزين الرسائل غير متاح. تحقق من ترحيلات قاعدة البيانات ثم أعد المحاولة.", reference: "المرجع", account: "الحساب", application: "الطلب", nextAttempt: "المحاولة القادمة", diagnostics: "رمز التشخيص",
    states: { pending: "قيد الانتظار", processing: "قيد المعالجة", sent: "قبلها مزود البريد", failed: "فشلت" },
    deliveries: { pending: "لم ترسل للمزود", accepted: "قبلها المزود", sent: "جار التسليم", delayed: "تأخر التسليم", delivered: "وصلت إلى خادم المستلم", bounced: "رفضها المستلم", complained: "تم الإبلاغ عنها كرسالة مزعجة", failed: "فشل التسليم", cancelled: "ملغاة", unknown: "التسليم غير مؤكد" },
    kinds: { registration: "تسجيل عضوية", approved: "تفعيل العضوية", application_received: "استلام الطلب", application_review: "تحديث الطلب" },
  },
};
type Configuration = ReturnType<typeof emailConfiguration>;

export function EmailQueue() {
  const { language } = useLanguage();
  const t = copy[language];
  const [items, setItems] = React.useState<EmailQueueItem[]>([]);
  const [configuration, setConfiguration] = React.useState<Configuration | null>(null);
  const [page, setPage] = React.useState(1);
  const [total, setTotal] = React.useState(0);
  const [observedAt, setObservedAt] = React.useState(0);
  const [filters, setFilters] = React.useState({ search: "", status: "", delivery: "" });
  const [revision, refresh] = React.useReducer((n) => n + 1, 0);
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState("");
  const [error, setError] = React.useState("");
  const [result, setResult] = React.useState<{ accepted: number; failed: number } | "queued" | null>(null);

  React.useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(page), ...filters });
    if (!filters.status) params.delete("status");
    if (!filters.delivery) params.delete("delivery");
    fetch(`/api/recruitment/email?${params}`, { cache: "no-store", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(20000)]) })
      .then(async (response) => {
        const data = await response.json();
        if (controller.signal.aborted) return;
        if (data.configuration) setConfiguration(data.configuration);
        if (!response.ok) throw Error(data.error ?? "failed");
        setItems(data.items); setTotal(data.total); setObservedAt(Date.now()); setError("");
      }).catch((e) => { if (!controller.signal.aborted) { setItems([]); setError(e instanceof Error ? e.message : "failed"); } })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [page, filters, revision]);
  React.useEffect(() => {
    const interval = setInterval(() => { if (document.visibilityState === "visible") refresh(); }, 30_000);
    const resume = () => refresh();
    window.addEventListener("focus", resume);
    window.addEventListener("online", resume);
    return () => { clearInterval(interval); window.removeEventListener("focus", resume); window.removeEventListener("online", resume); };
  }, []);

  async function act(item?: EmailQueueItem) {
    if (busy) return;
    setBusy(item?.id ?? "process"); setError(""); setResult(null);
    try {
      const response = await fetch("/api/recruitment/email", {
        method: item ? "PATCH" : "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item ? { id: item.id, attempts: item.attempts } : {}), signal: AbortSignal.timeout(125000),
      });
      const data = await response.json();
      if (data.configuration) setConfiguration(data.configuration);
      if (!response.ok) throw Error(data.error ?? "failed");
      setResult(item ? "queued" : { accepted: data.accepted, failed: data.failed });
      refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "failed"); }
    finally { setBusy(""); }
  }
  const errorMessage = error === "credentials" ? t.denied : error === "conflict" ? t.conflict : error === "email_configuration" ? t.setup : error === "queue_unavailable" ? t.queueUnavailable : t.error;
  return <section aria-labelledby="email-queue-title" className="min-w-0 space-y-5" dir={language === "ar" ? "rtl" : "ltr"}>
    <div className="flex flex-wrap items-center justify-between gap-4">
      <h2 id="email-queue-title" className="text-xl font-bold">{t.title}</h2>
      <button type="button" className="r-button" disabled={!!busy || !configuration?.ready} onClick={() => void act()}>
        {busy === "process" ? <LoaderCircle size={17} className="shrink-0 animate-spin"/> : <Mail size={17} className="shrink-0"/>}<span>{t.process}</span>
      </button>
    </div>
    {configuration && (!configuration.ready || !configuration.deliveryTracking) && <div role="status" className="space-y-3 border-s-2 border-amber-400 bg-amber-400/5 p-4 text-sm">
      {configuration.missing.length > 0 && <div><p className="font-semibold">{t.missing}</p><ul className="mt-2 space-y-1" dir="ltr">{configuration.missing.map((key) => <li className="break-all font-mono text-xs" key={key}>{key}</li>)}</ul></div>}
      {configuration.invalid.length > 0 && <div><p className="font-semibold">{t.invalid}</p><ul className="mt-2 space-y-1" dir="ltr">{configuration.invalid.map((key) => <li className="break-all font-mono text-xs" key={key}>{key}</li>)}</ul></div>}
      {!configuration.deliveryTracking && <p className="break-words">{t.tracking}</p>}
    </div>}
    <p className="text-sm text-muted-foreground">{t.authMail}</p>
    <form className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(200px,1fr)_auto_auto_auto]" onSubmit={(event) => {
      event.preventDefault(); const form = new FormData(event.currentTarget); setLoading(true); setPage(1);
      setFilters({ search: String(form.get("search") ?? ""), status: String(form.get("status") ?? ""), delivery: String(form.get("delivery") ?? "") });
    }}>
      <input className="r-input min-w-0" name="search" maxLength={100} placeholder={t.search} aria-label={t.search}/>
      <select className="r-input min-w-0" name="status" aria-label={t.all}><option value="">{t.all}</option>{emailJobStatuses.map((status) => <option key={status} value={status}>{t.states[status]}</option>)}</select>
      <select className="r-input min-w-0" name="delivery" aria-label={t.delivery}><option value="">{t.delivery}</option>{emailDeliveryStatuses.map((status) => <option key={status} value={status}>{t.deliveries[status]}</option>)}</select>
      <div className="flex gap-2"><button type="submit" className="r-icon" aria-label={t.searchButton} title={t.searchButton}><Search size={18}/></button><button type="button" className="r-icon" aria-label={t.refresh} title={t.refresh} disabled={loading} onClick={() => { setLoading(true); refresh(); }}><RefreshCw size={18}/></button></div>
    </form>
    {error && <p role="alert" className="rounded-md border border-red-400/30 bg-red-400/5 p-4 text-sm">{errorMessage}</p>}
    {result && <p role="status" className="text-sm text-emerald-400">{result === "queued" ? t.queued : `${t.accepted}: ${result.accepted} · ${t.failures}: ${result.failed}`}</p>}
    {loading ? <div role="status" aria-label={t.loading} className="space-y-3 py-5">{[1, 2, 3].map((n) => <div key={n} className="h-24 animate-pulse rounded-md bg-muted"/>)}</div> : !error && !items.length ? <p className="border-y border-border py-10 text-center text-sm text-muted-foreground">{t.empty}</p> : <div className="divide-y divide-border border-y border-border">{items.map((item) => {
      const retryable = item.status === "failed" && !item.terminal && item.attempts > 0 && item.attempts < 5 && (!item.first_attempt_at || Date.parse(item.first_attempt_at) > observedAt - 23 * 3600000);
      return <article key={item.id} className="min-w-0 space-y-3 py-5 text-sm">
        <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h3 className="font-semibold">{t.kinds[item.kind as keyof typeof t.kinds] ?? item.kind}</h3><p className="mt-1 text-xs text-muted-foreground">{new Date(item.created_at).toLocaleString(language)}</p></div><span className="max-w-full break-words text-xs font-semibold text-emerald-400">{t.deliveries[item.delivery_status]}</span></div>
        <dl className="grid gap-x-6 gap-y-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
          <div className="min-w-0"><dt className="text-muted-foreground">{t.reference}</dt><dd className="mt-1 break-all font-mono" dir="ltr">{item.id}</dd></div>
          <div className="min-w-0"><dt className="text-muted-foreground">{item.application_id ? t.application : t.account}</dt><dd className="mt-1 break-all font-mono" dir="ltr">{item.application_id ?? item.member_id ?? "-"}</dd></div>
          <div><dt className="text-muted-foreground">{t.attempt}</dt><dd className="mt-1">{item.attempts} / 5 · {t.states[item.status]}</dd></div>
        </dl>
        {item.last_error && <p className="break-all text-xs text-muted-foreground">{t.diagnostics}: <code>{item.last_error}</code></p>}
        {item.status === "failed" && item.terminal && <p className="text-xs text-muted-foreground">{t.stop}</p>}
        {retryable && <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-muted-foreground">{t.nextAttempt}: {new Date(item.next_attempt_at).toLocaleString(language)}</p><button type="button" className="r-icon" title={t.retry} aria-label={`${t.retry}: ${item.id}`} disabled={!!busy || !configuration?.ready} onClick={() => void act(item)}>{busy === item.id ? <LoaderCircle size={16} className="animate-spin"/> : <RotateCcw size={16}/>}</button></div>}
      </article>;
    })}</div>}
    {!error && <nav aria-label={t.title} className="flex items-center justify-between gap-3 text-sm"><p aria-live="polite">{t.pagination(total, page, Math.max(1, Math.ceil(total / 25)))}</p><div className="flex gap-2"><button type="button" className="r-icon" title={t.previous} aria-label={t.previous} disabled={loading || page <= 1} onClick={() => { setLoading(true); setPage(page - 1); }}><ChevronLeft size={18} className="rtl:rotate-180"/></button><button type="button" className="r-icon" title={t.next} aria-label={t.next} disabled={loading || page * 25 >= total} onClick={() => { setLoading(true); setPage(page + 1); }}><ChevronRight size={18} className="rtl:rotate-180"/></button></div></nav>}
  </section>;
}
