"use client";
import React from "react";
import { Save, ShieldCheck, X } from "lucide-react";
import { useLanguage } from "@/i18n/language-context";
import type { Permission } from "@/lib/auth/permissions";

const copy = {
  en: { title: "Workflow permissions", careers: "Careers & Collaborations", members: "Members & Referrals", read: "Read", update: "Review and update", broad: "Full legacy platform access", broadNotice: "Full platform access includes BOTH workflows. Remove it to delegate only the selected workflow.", save: "Save permissions", close: "Close", loading: "Loading permissions…", failed: "Could not load or save permissions. Retry.", conflict: "Permissions changed elsewhere. Close and reopen this window.", confirm: "Apply these administrative permissions?", other: "Other explicit permissions are preserved." },
  fr: { title: "Autorisations des parcours", careers: "Carrières & collaborations", members: "Membres & parrainage", read: "Consulter", update: "Examiner et modifier", broad: "Accès général à la plateforme", broadNotice: "L'accès général inclut LES DEUX parcours. Retirez-le pour déléguer uniquement le parcours sélectionné.", save: "Enregistrer les autorisations", close: "Fermer", loading: "Chargement des autorisations…", failed: "Impossible de charger ou d'enregistrer les autorisations. Réessayez.", conflict: "Les autorisations ont changé. Fermez et rouvrez cette fenêtre.", confirm: "Appliquer ces autorisations administratives ?", other: "Les autres autorisations explicites sont conservées." },
  ar: { title: "صلاحيات المسارات", careers: "الوظائف والتعاون المهني", members: "الأعضاء والإحالات", read: "عرض", update: "مراجعة وتعديل", broad: "وصول عام إلى المنصة", broadNotice: "الوصول العام يشمل المسارين معًا. أزله لتفويض المسار المحدد فقط.", save: "حفظ الصلاحيات", close: "إغلاق", loading: "جار تحميل الصلاحيات…", failed: "تعذر تحميل الصلاحيات أو حفظها. أعد المحاولة.", conflict: "تغيرت الصلاحيات. أغلق النافذة وافتحها مجددًا.", confirm: "تطبيق هذه الصلاحيات الإدارية؟", other: "يتم الاحتفاظ بالصلاحيات الصريحة الأخرى." },
};
export function WorkflowPermissions({ target, name, onClose }: { target: string; name: string; onClose: () => void }) {
  const { language } = useLanguage();
  const t = copy[language];
  const dialog = React.useRef<HTMLDialogElement>(null);
  const [grants, setGrants] = React.useState<Permission[] | null>(null);
  const [expected, setExpected] = React.useState<Permission[]>([]);
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    dialog.current?.showModal();
    const controller = new AbortController();
    fetch(`/api/admin/permissions?target=${target}`, { cache: "no-store", signal: controller.signal }).then(async (response) => {
      if (!response.ok) throw Error("failed");
      const data = await response.json();
      if (!controller.signal.aborted) { setGrants(data.permissions); setExpected(data.permissions); }
    }).catch(() => { if (!controller.signal.aborted) setError("failed"); });
    return () => controller.abort();
  }, [target]);
  function toggle(permission: Permission, checked: boolean) {
    setGrants((previous) => {
      const next = new Set(previous ?? []);
      if (checked) next.add(permission); else next.delete(permission);
      if (checked && permission.endsWith(".update")) next.add(permission.replace(".update", ".read") as Permission);
      if (!checked && permission.endsWith(".read")) next.delete(permission.replace(".read", ".update") as Permission);
      return [...next];
    });
  }
  async function save() {
    if (!grants || !window.confirm(t.confirm)) return;
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/admin/permissions", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ target, expected, desired: grants }), signal: AbortSignal.timeout(15000) });
      const body = await response.json();
      if (!response.ok) throw Error(body.error ?? "failed");
      onClose();
    } catch (error) { setError(error instanceof Error && error.message === "conflict" ? "conflict" : "failed"); }
    finally { setBusy(false); }
  }
  return <dialog ref={dialog} aria-labelledby="workflow-permissions-title" onCancel={onClose} onClose={onClose} className="fixed m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-md border border-white/15 bg-[#15181e] p-5 text-white backdrop:bg-black/70 sm:p-7" dir={language === "ar" ? "rtl" : "ltr"}>
    <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h2 id="workflow-permissions-title" className="text-xl font-bold">{t.title}</h2><p className="mt-2 break-all text-sm text-white/60">{name}</p></div><button type="button" className="r-icon" title={t.close} aria-label={t.close} onClick={onClose}><X size={18}/></button></div>
    {error && <p role="alert" className="mt-5 rounded-md border border-red-400/30 p-3 text-sm">{error === "conflict" ? t.conflict : t.failed}</p>}
    {!grants ? <p role="status" className="py-6">{error ? t.failed : t.loading}</p> : <div className="mt-6 space-y-6">
      <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" checked={grants.includes("platform.manage")} disabled={busy} onChange={(e) => toggle("platform.manage", e.target.checked)}/><ShieldCheck size={18} className="shrink-0"/>{t.broad}</label>
      {grants.includes("platform.manage") && <p className="border-s-2 border-amber-400 p-3 text-sm text-amber-200">{t.broadNotice}</p>}
      {(["recruitment", "members"] as const).map((scope) => <fieldset key={scope} className="space-y-2 border-t border-white/10 pt-4"><legend className="font-semibold">{scope === "recruitment" ? t.careers : t.members}</legend>{(["read", "update"] as const).map((action) => <label key={action} className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" disabled={busy || grants.includes("platform.manage")} checked={grants.includes("platform.manage") || grants.includes(`${scope}.${action}`)} onChange={(e) => toggle(`${scope}.${action}`, e.target.checked)}/>{t[action]}</label>)}</fieldset>)}
      <p className="text-xs text-white/60">{t.other}</p>
      <button type="button" className="r-button" disabled={busy} onClick={() => void save()}><Save size={17}/>{t.save}</button>
    </div>}
  </dialog>;
}
