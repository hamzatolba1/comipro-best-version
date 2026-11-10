"use client";
import React from "react";
import Link from "next/link";
import { Search, RefreshCw, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { useLanguage } from "@/i18n/language-context";
import { roleLabels, userRoles, type UserRole } from "@/lib/auth/roles";
import { useRealtimeRefresh } from "@/lib/realtime/use-realtime-refresh";
import { toast } from "sonner";
import { WorkflowPermissions } from "./workflow-permissions";
import { ConfirmedDeleteButton } from "./confirmed-delete-button";
import { AdminPasswordResetButton } from "./password-reset-manager";

export type AdminUser = {
  id: string; full_name: string | null; first_name: string | null; last_name: string | null;
  email: string | null; phone: string | null; company_name: string | null; country: string | null;
  city: string | null; role: UserRole; blocked: boolean; recruitment_can_update: boolean; created_at: string;
};
const copy = {
  en: { search: "Search name, email, phone or account ID", all: "All roles", blocked: "Blocked", block: "Block", unblock: "Unblock", write: "Update recruitment statuses and notes", read: "Recruitment access: read only", empty: "No matching accounts", retry: "Could not load accounts. Please retry.", saved: "Account permissions saved", confirm: "Save these account permissions?", next: "Next", previous: "Previous", refresh: "Refresh", delete: "Delete account", deleteTitle: "Permanently delete this account?", deleteDescription: "This permanently removes the login and associated account data, which may include orders, messages, support tickets, membership details, and uploaded files. Use Block instead when you need to preserve history. Type the exact email or account ID to continue.", confirmDelete: "Email or account ID", recruitmentRecords: "Recruitment records", jobApplications: "Job applications", cancel: "Cancel" },
  fr: { search: "Nom, email, téléphone ou identifiant du compte", all: "Tous les rôles", blocked: "Bloqué", block: "Bloquer", unblock: "Débloquer", write: "Modifier les statuts et notes de recrutement", read: "Recrutement : lecture seule", empty: "Aucun compte correspondant", retry: "Impossible de charger les comptes. Réessayez.", saved: "Autorisations enregistrées", confirm: "Enregistrer ces autorisations ?", next: "Suivant", previous: "Précédent", refresh: "Actualiser", delete: "Supprimer le compte", deleteTitle: "Supprimer définitivement ce compte ?", deleteDescription: "Cette action supprime définitivement la connexion et les données associées, notamment les commandes, messages, demandes d’assistance, l’adhésion et les fichiers. Utilisez plutôt Bloquer pour conserver l’historique. Saisissez l’e-mail exact ou l’identifiant du compte.", confirmDelete: "E-mail ou identifiant", recruitmentRecords: "Données de recrutement", jobApplications: "Candidatures d’emploi", cancel: "Annuler" },
  ar: { search: "الاسم أو البريد أو الهاتف أو معرّف الحساب", all: "جميع الأدوار", blocked: "محظور", block: "حظر", unblock: "إلغاء الحظر", write: "تعديل حالات وملاحظات التوظيف", read: "التوظيف: قراءة فقط", empty: "لا توجد حسابات مطابقة", retry: "تعذر تحميل الحسابات. أعد المحاولة.", saved: "تم حفظ الصلاحيات", confirm: "حفظ صلاحيات هذا الحساب؟", next: "التالي", previous: "السابق", refresh: "تحديث", delete: "حذف الحساب", deleteTitle: "حذف هذا الحساب نهائيًا؟", deleteDescription: "سيؤدي ذلك إلى حذف تسجيل الدخول والبيانات المرتبطة نهائيًا، وقد تشمل الطلبات والرسائل والدعم والعضوية والملفات. استخدم الحظر بدلًا من ذلك للاحتفاظ بالسجل. اكتب البريد الإلكتروني أو معرّف الحساب بالكامل للتأكيد.", confirmDelete: "البريد الإلكتروني أو معرّف الحساب", recruitmentRecords: "سجلات التوظيف", jobApplications: "طلبات التوظيف", cancel: "إلغاء" },
};
export function AdminUsersManager() {
  const { role, user, permissions } = useAuth();
  const { language } = useLanguage();
  const t = copy[language];
  const [users, setUsers] = React.useState<AdminUser[]>([]);
  const [filters, setFilters] = React.useState({ search: "", role: "" });
  const [page, setPage] = React.useState(1);
  const [total, setTotal] = React.useState(0);
  const [revision, refresh] = React.useReducer((v) => v + 1, 0);
  const [busy, setBusy] = React.useState(true);
  const [error, setError] = React.useState("");
  const [saving, setSaving] = React.useState("");
  const [selected, setSelected] = React.useState<AdminUser | null>(null);
  useRealtimeRefresh("account-directory", [{ table: "profiles" }], async () => refresh());
  React.useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(page), ...filters });
    if (!filters.role) params.delete("role");
    fetch(`/api/admin/users?${params}`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw Error(data.error);
        if (controller.signal.aborted) return;
        const lastPage = Math.max(1, Math.ceil(data.total / 25));
        if (page > lastPage) { setPage(lastPage); return; }
        setUsers(data.users); setTotal(data.total); setError("");
      }).catch((e) => { if (!controller.signal.aborted) { setError(e.message); setUsers([]); } })
      .finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [filters, page, revision]);
  async function patch(account: AdminUser, changes: { role?: UserRole; blocked?: boolean; recruitment_can_update?: boolean }) {
    if (saving || !window.confirm(t.confirm)) return;
    setSaving(account.id);
    try {
      const response = await fetch("/api/admin/users", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: account.id, ...changes, expected: { role: account.role, blocked: account.blocked, recruitment_can_update: account.recruitment_can_update } }) });
      const data = await response.json();
      if (!response.ok) throw Error(data.error);
      toast.success(t.saved); refresh();
    } catch (e) { toast.error(e instanceof Error ? e.message : t.retry); }
    finally { setSaving(""); }
  }
  async function deleteAccount(account: AdminUser, confirmation: string) {
    const response = await fetch("/api/admin/users", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: account.id, confirmation }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || t.retry);
    refresh();
  }
  return <div className="space-y-5">
    <form className="flex flex-wrap gap-3" onSubmit={(event) => {
      event.preventDefault(); const data = new FormData(event.currentTarget);
      setBusy(true); setPage(1); setFilters({ search: String(data.get("search") || ""), role: String(data.get("role") || "") });
    }}>
      <input name="search" aria-label={t.search} placeholder={t.search} maxLength={100} className="min-w-0 flex-1 basis-64 rounded-md border border-white/15 bg-black/20 px-3 py-3 text-sm" />
      <select name="role" aria-label={t.all} className="rounded-md border border-white/15 bg-[#171a20] px-3 text-sm"><option value="">{t.all}</option>{userRoles.map((v) => <option key={v} value={v}>{roleLabels[language][v]}</option>)}</select>
      <button className="r-secondary" aria-label={t.search}><Search size={18} /></button>
      <button type="button" className="r-icon" title={t.refresh} aria-label={t.refresh} onClick={() => { setBusy(true); refresh(); }}><RefreshCw size={18}/></button>
      {permissions.includes("recruitment.read") && <Link className="r-secondary" href="/admin/recruitment/applications">{t.jobApplications}</Link>}
    </form>
    {error ? <p role="alert" className="border border-red-400/30 p-4 text-red-200">{error || t.retry}</p> : busy ? <p role="status" className="flex justify-center p-8"><Loader2 className="animate-spin"/></p> : users.length === 0 ? <p className="py-12 text-center text-white/60">{t.empty}</p> : <div className="divide-y divide-white/10 border-y border-white/10">
      {users.map((account) => {
        const name = account.full_name || account.email || account.id;
        const isOwner = role === "super_admin";
        const self = account.id === user?.id;
        return <article key={account.id} className="grid min-w-0 gap-4 py-5 lg:grid-cols-[1fr_auto]">
          <div className="min-w-0"><p className="text-xs font-semibold text-emerald-300">{roleLabels[language][account.role]}{account.blocked ? ` · ${t.blocked}` : ""}</p><h2 className="mt-2 break-words font-bold">{name}</h2><p className="break-all text-sm text-white/60">{account.email}</p><p className="mt-1 break-all text-xs text-white/40">{account.id}</p>{account.role === "recruitment_manager" && !account.recruitment_can_update && <p className="mt-2 text-sm text-white/60">{t.read}</p>}</div>
          <div className="flex flex-wrap items-center gap-3 lg:max-w-md">
            <select aria-label={`Role: ${name}`} value={account.role} disabled={!isOwner || !!saving || self} onChange={(e) => void patch(account, { role: e.target.value as UserRole })} className="h-11 max-w-full rounded-md border border-white/15 bg-[#171a20] px-3 text-sm disabled:opacity-60">{userRoles.map((v) => <option key={v} value={v}>{roleLabels[language][v]}</option>)}</select>
            <button className="r-secondary" disabled={!!saving || self || (!isOwner && account.role !== "client")} onClick={() => void patch(account, { blocked: !account.blocked })}>{account.blocked ? t.unblock : t.block}</button>
            {isOwner && !self && <AdminPasswordResetButton userId={account.id} name={name} email={account.email} role={account.role} />}
            {isOwner && account.role === "admin" && <button type="button" className="r-secondary" onClick={() => setSelected(account)}>{language === "ar" ? "صلاحيات المسارات" : language === "fr" ? "Autorisations des parcours" : "Workflow permissions"}</button>}
            {permissions.includes("members.read") && <Link className="r-secondary" href={`/admin/recruitment?tab=members&member=${encodeURIComponent(account.id)}`}>{t.recruitmentRecords}</Link>}
            {isOwner && !self && <ConfirmedDeleteButton
              label={t.delete}
              title={t.deleteTitle}
              description={t.deleteDescription}
              confirmationLabel={t.confirmDelete}
              confirmationPhrase={account.email || account.id}
              cancelLabel={t.cancel}
              disabled={!!saving}
              onDelete={(confirmation) => deleteAccount(account, confirmation)}
            />}
            {account.role === "recruitment_manager" && <label className="flex basis-full items-start gap-2 text-sm"><input className="mt-1" type="checkbox" checked={account.recruitment_can_update} disabled={!isOwner || !!saving} onChange={(e) => void patch(account, { recruitment_can_update: e.target.checked })}/>{t.write}</label>}
          </div>
        </article>;
      })}
    </div>}
    {!error && <div className="flex items-center justify-between gap-3 text-sm"><p>{total} · {page} / {Math.max(1, Math.ceil(total / 25))}</p><div className="flex gap-2"><button className="r-icon" title={t.previous} aria-label={t.previous} disabled={busy || page === 1} onClick={() => { setBusy(true); setPage(page - 1); }}><ChevronLeft size={18}/></button><button className="r-icon" title={t.next} aria-label={t.next} disabled={busy || page * 25 >= total} onClick={() => { setBusy(true); setPage(page + 1); }}><ChevronRight size={18}/></button></div></div>}
    {selected && <WorkflowPermissions target={selected.id} name={selected.full_name || selected.email || selected.id} onClose={() => { setSelected(null); refresh(); }}/>}
  </div>;
}
