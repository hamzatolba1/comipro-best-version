"use client";

import React from "react";
import { Clipboard, Eye, EyeOff, KeyRound, LoaderCircle, RefreshCw, ShieldCheck } from "lucide-react";
import { roleLabels, type UserRole } from "@/lib/auth/roles";
import { generateTemporaryPassword } from "@/lib/security/admin-password-reset";
import { useLanguage } from "@/i18n/language-context";
import { adminPasswordText } from "@/i18n/admin-password";

export function AdminPasswordResetButton({
  userId,
  name,
  email,
  role,
  accountType,
}: {
  userId: string;
  name: string;
  email: string | null;
  role: UserRole;
  accountType?: string;
}) {
  const { language } = useLanguage();
  const t = adminPasswordText[language];
  const dialog = React.useRef<HTMLDialogElement>(null);
  const [password, setPassword] = React.useState("");
  const [confirmation, setConfirmation] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [method, setMethod] = React.useState<"manual" | "generated">("manual");
  const [busy, setBusy] = React.useState(false);
  const [complete, setComplete] = React.useState(false);
  const [auditWarning, setAuditWarning] = React.useState(false);
  const [error, setError] = React.useState("");
  const titleId = React.useId();
  const matching = password.length >= 12 && password === confirmation;

  function open() {
    setPassword("");
    setConfirmation("");
    setShowPassword(false);
    setMethod("manual");
    setComplete(false);
    setAuditWarning(false);
    setError("");
    dialog.current?.showModal();
  }

  function close() {
    if (busy) return;
    dialog.current?.close();
    setPassword("");
    setConfirmation("");
    setError("");
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !matching || complete) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/users/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: userId, password, confirmation, method }),
      });
      const data = await response.json();
      if (!response.ok) {
        const message = response.status === 429 ? t.tooMany
          : response.status === 400 ? t.invalid
            : response.status === 403 ? t.unauthorized
              : response.status === 404 ? t.accountMissing
                : response.status === 409 ? t.selfReset
                  : t.failure;
        throw new Error(message);
      }
      setComplete(true);
      setAuditWarning(data.auditRecorded === false);
      setConfirmation("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t.failure);
    } finally {
      setBusy(false);
    }
  }

  async function copyPassword() {
    try {
      await navigator.clipboard.writeText(password);
      setError(t.copied);
    } catch {
      setError(t.copyFailed);
    }
  }

  return <>
    <button type="button" className="r-secondary" onClick={open}>
      <KeyRound size={16} aria-hidden="true" />
      {t.changePassword}
    </button>
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); close(); }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-md border border-white/10 bg-[#191c22] p-5 text-white shadow-2xl backdrop:bg-black/70 sm:p-6"
    >
      <form onSubmit={submit} className="space-y-5">
        <header>
          <h2 id={titleId} className="text-xl font-bold">{t.title}</h2>
          <p className="mt-2 text-sm leading-6 text-white/60">{t.description}</p>
        </header>
        <div className="rounded-md border border-white/10 bg-black/15 p-4 text-sm">
          <p className="font-semibold">{t.target}: {name}</p>
          <p className="mt-1 break-all text-white/65">{t.email}: {email || "—"}</p>
          <p className="mt-1 text-white/65">{t.role}: {accountType || roleLabels[language][role]}</p>
        </div>
        {complete ? (
          <div role="status" className="space-y-3 rounded-md border border-emerald-400/30 bg-emerald-950/20 p-4">
            <p className="font-semibold text-emerald-200">{t.success}</p>
            <p className="text-sm text-white/65">{t.secureNotice}</p>
            {auditWarning && <p className="text-sm text-amber-200">{t.auditWarning}</p>}
          </div>
        ) : (
          <>
            <label className="grid gap-2 text-sm font-medium">
              {t.newPassword}
              <span className="flex gap-2">
                <input
                  className="r-input min-w-0 flex-1"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => { setPassword(event.target.value); setMethod("manual"); setError(""); }}
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={128}
                  required
                  disabled={busy}
                  aria-describedby={`${titleId}-password-help`}
                />
                <button type="button" className="r-icon shrink-0" aria-label={showPassword ? t.hidePassword : t.showPassword} title={showPassword ? t.hidePassword : t.showPassword} onClick={() => setShowPassword((visible) => !visible)}>
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
            </label>
            <p id={`${titleId}-password-help`} className="-mt-3 text-xs text-white/50">{t.minLength}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="r-secondary" onClick={() => { setPassword(generateTemporaryPassword()); setConfirmation(""); setMethod("generated"); setError(""); }} disabled={busy}>
                <RefreshCw size={16} aria-hidden="true" />{t.generate}
              </button>
              {password && <button type="button" className="r-secondary" onClick={() => void copyPassword()}>
                <Clipboard size={16} aria-hidden="true" />{t.copy}
              </button>}
            </div>
            <label className="grid gap-2 text-sm font-medium">
              {t.confirmPassword}
              <input
                className="r-input"
                type={showPassword ? "text" : "password"}
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
                autoComplete="new-password"
                minLength={12}
                maxLength={128}
                required
                disabled={busy}
              />
            </label>
          </>
        )}
        {error && !complete && <p role="status" className="text-sm text-white/70">{error}</p>}
        {error && complete && <p role="status" className="text-sm text-emerald-200">{error}</p>}
        {!complete && <p className="flex items-start gap-2 text-xs text-white/55"><ShieldCheck size={15} className="mt-0.5 shrink-0" />{t.secureNotice}</p>}
        <div className="flex flex-wrap justify-end gap-3 border-t border-white/10 pt-4">
          {!complete && <button type="button" className="r-secondary" onClick={close} disabled={busy}>{t.cancel}</button>}
          {complete && <button type="button" className="r-secondary" onClick={() => void copyPassword()}><Clipboard size={16} />{t.copy}</button>}
          {complete ? (
            <button type="button" className="r-button" onClick={close}>{t.done}</button>
          ) : (
            <button type="submit" className="r-button" disabled={busy || !matching}>
              {busy ? <LoaderCircle size={16} className="animate-spin" /> : <KeyRound size={16} />}
              {busy ? t.saving : t.submit}
            </button>
          )}
        </div>
      </form>
    </dialog>
  </>;
}

type AuditItem = {
  admin_id: string | null;
  admin_name: string | null;
  admin_email: string | null;
  target_id: string | null;
  target_name: string | null;
  target_email: string | null;
  metadata: { account_role?: string; method?: "manual" | "generated"; outcome?: "success" | "failure" } | null;
  created_at: string;
};

export function AdminPasswordAuditManager() {
  const { language } = useLanguage();
  const t = adminPasswordText[language];
  const [items, setItems] = React.useState<AuditItem[]>([]);
  const [page, setPage] = React.useState(1);
  const [total, setTotal] = React.useState(0);
  const [busy, setBusy] = React.useState(true);
  const [error, setError] = React.useState("");
  const [revision, refresh] = React.useReducer((value) => value + 1, 0);

  React.useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/admin/password-audit?page=${page}`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || t.loadFailed);
        if (!controller.signal.aborted) { setItems(data.items); setTotal(data.total); setError(""); }
      })
      .catch((cause) => { if (!controller.signal.aborted) { setError(cause instanceof Error ? cause.message : t.loadFailed); setItems([]); } })
      .finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [page, revision, t.loadFailed]);

  const date = React.useMemo(() => new Intl.DateTimeFormat(language, {
    dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Casablanca",
  }), [language]);

  return <div className="space-y-6 text-white" dir={language === "ar" ? "rtl" : "ltr"}>
    <header className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
      <div>
        <p className="text-sm font-semibold text-emerald-300">{t.title}</p>
        <h1 className="mt-2 text-3xl font-bold">{t.historyTitle}</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-white/60">{t.historyDescription}</p>
      </div>
      <button type="button" className="r-icon" title={t.refresh} aria-label={t.refresh} onClick={() => { setBusy(true); refresh(); }}><RefreshCw size={18} /></button>
    </header>
    {error ? <p role="alert" className="rounded-md border border-red-400/30 p-4 text-red-200">{error}</p> : busy ? <p role="status" className="py-10 text-center text-white/60">{t.loading}</p> : !items.length ? <p className="py-10 text-center text-white/60">{t.empty}</p> : (
      <div className="overflow-x-auto rounded-md border border-white/10">
        <table className="w-full min-w-[860px] text-start text-sm">
          <thead className="bg-white/[0.06]"><tr>{[t.administrator, t.account, t.role, t.method, t.outcome, t.date].map((label) => <th key={label} className="p-3 font-semibold">{label}</th>)}</tr></thead>
          <tbody>{items.map((item, index) => <tr key={`${item.target_id}-${item.created_at}-${index}`} className="border-t border-white/10 align-top">
            <td className="p-3"><p>{item.admin_name || item.admin_email || item.admin_id || t.unknownAccount}</p>{item.admin_name && <p className="mt-1 text-xs text-white/50">{item.admin_email}</p>}</td>
            <td className="p-3"><p>{item.target_name || item.target_email || t.unknownAccount}</p>{item.target_email && item.target_name && <p className="mt-1 text-xs text-white/50">{item.target_email}</p>}<p className="mt-1 break-all font-mono text-[10px] text-white/35">{item.target_id}</p></td>
            <td className="p-3">{item.metadata?.account_role || "—"}</td>
            <td className="p-3">{item.metadata?.method === "generated" ? t.generated : t.manual}</td>
            <td className={`p-3 font-semibold ${item.metadata?.outcome === "success" ? "text-emerald-300" : "text-red-300"}`}>{item.metadata?.outcome === "success" ? t.succeeded : t.failed}</td>
            <td className="p-3 whitespace-nowrap text-white/60">{date.format(new Date(item.created_at))}</td>
          </tr>)}</tbody>
        </table>
      </div>
    )}
    <div className="flex items-center justify-between gap-3 text-sm">
      <p>{total} · {t.page} {page} / {Math.max(1, Math.ceil(total / 50))}</p>
      <div className="flex gap-2">
        <button className="r-secondary" disabled={busy || page === 1} onClick={() => { setBusy(true); setPage((value) => value - 1); }}>{t.previous}</button>
        <button className="r-secondary" disabled={busy || page * 50 >= total} onClick={() => { setBusy(true); setPage((value) => value + 1); }}>{t.next}</button>
      </div>
    </div>
  </div>;
}
