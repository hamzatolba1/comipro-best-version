"use client";
import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useHydrated } from "@/lib/use-hydrated";
import { useRealtimeRefresh } from "@/lib/realtime/use-realtime-refresh";
import { membershipText } from "@/lib/recruitment/membership";
import { ConfirmedDeleteButton } from "@/components/admin/confirmed-delete-button";
import { PromotionMediaManager } from "./promotion-media-manager";
import {
  Copy,
  Share2,
  LogOut,
  Phone,
  MessageCircle,
  X,
  Download,
  Search,
  Users,
  ArrowUpRight,
  KeyRound,
} from "lucide-react";
import {
  followUpStatuses,
  interests,
  type Lead,
  type Member,
} from "@/lib/recruitment/domain";
import {
  RAlert,
  RButton,
  RField,
  recruitmentRequest,
  useRecruitmentLanguage,
} from "./shared";

export type Summary = {
  total: number;
  new: number;
  contacted: number;
  follow_up: number;
  active_members: number;
  interest: { label: string; total: number }[];
  status: { label: string; total: number }[];
  city: { label: string; total: number }[];
  country: { label: string; total: number }[];
  member: { label: string; total: number }[];
  daily: { label: string; total: number }[];
};
export function SummaryCards({ summary }: { summary: Summary | null }) {
  const { t } = useRecruitmentLanguage();
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {(["total", "new", "contacted", "follow_up"] as const).map((key) => (
        <div key={key} className="rounded-md border border-border bg-card p-5">
          <p className="text-sm text-muted-foreground">{t[key]}</p>
          <p className="mt-3 text-3xl font-bold tabular-nums">
            {summary ? summary[key] : "…"}
          </p>
        </div>
      ))}
    </div>
  );
}
export function MemberDashboard({
  member,
  blocked,
  configured,
}: {
  member: Member | null;
  blocked: boolean;
  configured: boolean;
}) {
  const { t, language } = useRecruitmentLanguage();
  const membershipCopy = membershipText[language];
  const [copied, setCopied] = React.useState(false);
  const hydrated = useHydrated();
  const router = useRouter();
  useRealtimeRefresh("member-access", member ? [{ table: "recruitment_members", filter: `user_id=eq.${member.user_id}` }] : [], async () => router.refresh(), !!member);
  const url =
    hydrated && member
      ? `${window.location.origin}/recruitment/r/${member.referral_slug}`
      : "";
  const [error, setError] = React.useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setError("failed");
    }
  }
  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: t.referral, url });
      else await copy();
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError"))
        setError("failed");
    }
  }
  async function logout() {
    try {
      await recruitmentRequest("auth", "POST", { action: "logout" });
      router.push("/recruitment/login");
      router.refresh();
    } catch {
      setError("failed");
    }
  }
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-corporate-green">{t.members}</p>
          <h1 className="mt-2 text-3xl font-bold">
            {member?.full_name ?? t.overview}
          </h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link className="r-secondary" href="/recruitment/forgot-password">
            <KeyRound size={18} />
            {t.forgotten}
          </Link>
          <button className="r-secondary" onClick={logout}>
            <LogOut size={18} />
            {t.logout}
          </button>
        </div>
      </div>
      <RAlert code={error} />
      {!configured ? (
        <RAlert code="setup" />
      ) : blocked ? (
        <RAlert code="blockedNotice" />
      ) : !member ? (
        <Link className="r-button" href="/recruitment/register">
          {t.register}
        </Link>
      ) : member.status !== "active" ? (
        <section className="space-y-4 border-t border-border py-8">
          <p className="text-xl font-semibold">{t[member.status]}</p>
          <p role="status" className="text-sm leading-relaxed">{membershipCopy[member.status]}</p>
          <Link className="r-secondary" href="/contact">{membershipCopy.contact}</Link>
        </section>
      ) : (
        <>
          <div className="border-y border-border py-6">
            <p className="mb-3 text-sm font-semibold">{t.referral}</p>
            <div className="flex flex-wrap items-center gap-3">
              <input
                className="r-input min-w-0 flex-1"
                readOnly
                value={url}
                aria-label={t.referral}
                dir="ltr"
              />
              <button className="r-secondary" onClick={copy}>
                <Copy size={16} />
                {copied ? t.copied : t.copy}
              </button>
              <button className="r-secondary" onClick={share}>
                <Share2 size={16} />
                {t.share}
              </button>
            </div>
          </div>
          <PromotionMediaManager />
          <LeadWorkspace />
        </>
      )}
    </div>
  );
}
export function LeadWorkspace({
  admin = false,
  refreshKey = 0,
  limited = false,
  canWrite = true,
  initialMemberId = "",
}: {
  admin?: boolean;
  refreshKey?: number;
  limited?: boolean;
  canWrite?: boolean;
  initialMemberId?: string;
}) {
  const { t, language } = useRecruitmentLanguage();
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState("");
  const [interest, setInterest] = React.useState("");
  const [country, setCountry] = React.useState("");
  const [memberId, setMemberId] = React.useState(initialMemberId);
  const [members, setMembers] = React.useState<Member[]>([]);
  const [since, setSince] = React.useState("");
  const [until, setUntil] = React.useState("");
  const [oldest, setOldest] = React.useState(false);
  const [page, setPage] = React.useState(1);
  const [data, setData] = React.useState<Lead[]>([]);
  const [total, setTotal] = React.useState(0);
  const [summary, setSummary] = React.useState<Summary | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [selected, setSelected] = React.useState<Lead | null>(null);
  const [revision, setRevision] = React.useState(0);
  const canDelete = canWrite && (!admin || !limited);
  useRealtimeRefresh("recruitment-contacts", [{ table: "recruitment_leads" }], async () => setRevision((v) => v + 1));
  const params = React.useMemo(() => {
    const p = new URLSearchParams({
      admin: String(admin),
      page: String(page),
      oldest: String(oldest),
    });
    if (search) p.set("search", search);
    if (status) p.set("status", status);
    if (interest) p.set("interest", interest);
    if (country) p.set("country", country);
    if (memberId) p.set("member", memberId);
    if (since) p.set("since", `${since}T00:00:00.000Z`);
    if (until)
      p.set(
        "until",
        new Date(
          new Date(`${until}T00:00:00Z`).getTime() + 86400000,
        ).toISOString(),
      );
    return p;
  }, [
    admin,
    page,
    oldest,
    search,
    status,
    interest,
    country,
    memberId,
    since,
    until,
  ]);
  React.useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      Promise.all([
        recruitmentRequest(`manage?${params}`),
        limited ? Promise.resolve({ summary: null }) : recruitmentRequest(
          `manage?${new URLSearchParams({ admin: String(admin), view: "summary", ...(since ? { since: `${since}T00:00:00Z` } : {}), ...(until ? { until: new Date(new Date(`${until}T00:00:00Z`).getTime() + 86400000).toISOString() } : {}) })}`,
        ),
      ])
        .then(([rows, stats]) => {
          if (active) {
            setData(rows.items);
            setTotal(rows.total);
            setSummary(stats.summary);
            setError("");
          }
        })
        .catch((e) => {
          if (active) { setError(e.message); setData([]); setSummary(null); setSelected(null); }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [params, admin, revision, refreshKey, since, until, limited]);
  React.useEffect(() => {
    if (admin && !limited)
      recruitmentRequest("manage?admin=true&view=members")
        .then((d) => setMembers(d.items))
        .catch(() => {});
  }, [admin, limited]);
  function filter(change: () => void) {
    change();
    setPage(1);
  }
  async function exportCsv() {
    setError("");
    try {
      const p = new URLSearchParams(params);
      p.set("view", "export");
      const response = await fetch(`/api/recruitment/manage?${p}`);
      if (!response.ok) throw new Error((await response.json()).error);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "recruitment-contacts.csv";
      link.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "failed");
    }
  }
  async function deleteContact(lead: Lead, confirmation: string) {
    try {
      await recruitmentRequest("manage", "DELETE", { id: lead.id, confirmation });
      setSelected((current) => current?.id === lead.id ? null : current);
      setRevision((value) => value + 1);
    } catch (cause) {
      const code = cause instanceof Error ? cause.message : "failed";
      throw new Error(code === "not_found" ? t.not_found : code === "invalid" ? t.invalid : code === "limit" ? t.limit : t.failed);
    }
  }
  return (
    <div className="space-y-7">
      {!limited && <SummaryCards summary={summary} />}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">
          {t.leads}{" "}
          <span className="text-sm font-normal text-muted-foreground">
            ({total})
          </span>
        </h2>
        {!limited && <button className="r-secondary" onClick={exportCsv}>
          <Download size={16} />
          {t.export}
        </button>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="relative">
          <Search
            size={16}
            className="absolute start-3 top-4 text-muted-foreground"
          />
          <input
            className="r-input !ps-10"
            value={search}
            onChange={(e) => filter(() => setSearch(e.target.value))}
            placeholder={t.search}
            aria-label={t.search}
          />
        </label>
        <select
          className="r-input"
          aria-label={t.status}
          value={status}
          onChange={(e) => filter(() => setStatus(e.target.value))}
        >
          <option value="">
            {t.all} · {t.status}
          </option>
          {followUpStatuses.map((s) => (
            <option key={s} value={s}>
              {t[s]}
            </option>
          ))}
        </select>
        <select
          className="r-input"
          aria-label={t.interest}
          value={interest}
          onChange={(e) => filter(() => setInterest(e.target.value))}
        >
          <option value="">
            {t.all} · {t.interest}
          </option>
          {interests.map((s) => (
            <option key={s} value={s}>
              {s === "products" ? t.productInterest : s === "opportunity" ? t.opportunityInterest : t.bothInterests}
            </option>
          ))}
        </select>
        <select
          className="r-input"
          aria-label={t.date}
          value={String(oldest)}
          onChange={(e) => filter(() => setOldest(e.target.value === "true"))}
        >
          <option value="false">{t.newest}</option>
          <option value="true">{t.oldest}</option>
        </select>
        {admin && !limited && (
          <>
            <select
              className="r-input"
              aria-label={t.member}
              value={memberId}
              onChange={(e) => filter(() => setMemberId(e.target.value))}
            >
              <option value="">
                {t.all} · {t.member}
              </option>
              {members.map((m) => (
                <option key={m.user_id} value={m.user_id}>
                  {m.full_name}
                </option>
              ))}
            </select>
            <input
              className="r-input"
              value={country}
              placeholder={t.country}
              aria-label={t.country}
              onChange={(e) => filter(() => setCountry(e.target.value))}
            />
          </>
        )}
        <RField label={t.from}>
          <input
            className="r-input"
            type="date"
            value={since}
            onChange={(e) => filter(() => setSince(e.target.value))}
          />
        </RField>
        <RField label={t.to}>
          <input
            className="r-input"
            type="date"
            value={until}
            onChange={(e) => filter(() => setUntil(e.target.value))}
          />
        </RField>
      </div>
      <RAlert code={error} />
      <div className="overflow-x-auto rounded-md border border-border">
        <table className={`w-full ${canDelete ? "min-w-[900px]" : "min-w-[760px]"} text-start text-sm`}>
          <thead className="bg-muted text-muted-foreground">
            <tr>
              {[t.full_name, t.city, t.phone, t.interest, t.status, t.date, ...(canDelete ? [t.actions] : [])].map(
                (v, i) => (
                  <th key={i} className="p-4 text-start font-medium">
                    {v}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {loading
              ? Array.from({ length: 4 }, (_, i) => (
                  <tr key={i}>
                    <td colSpan={canDelete ? 7 : 6} className="p-4">
                      <div className="h-8 animate-pulse rounded bg-muted" />
                    </td>
                  </tr>
                ))
              : data.map((lead) => (
                  <tr
                    key={lead.id}
                    className="border-t border-border hover:bg-muted/50"
                  >
                    <td className="p-4">
                      <button
                        className="flex items-center gap-2 text-start font-semibold underline-offset-4 hover:underline"
                        onClick={() => setSelected(lead)}
                      >
                        {lead.full_name}
                        <ArrowUpRight size={14} />
                      </button>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {lead.email}
                      </p>
                      {admin && !limited && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {members.find((m) => m.user_id === lead.member_id)
                            ?.full_name ?? lead.member_id}
                        </p>
                      )}
                      {lead.duplicate_suspect && (
                        <span className="text-xs text-amber-600 dark:text-amber-300">
                          {t.duplicate}
                        </span>
                      )}
                    </td>
                    <td className="p-4">
                      {lead.city}
                      <p className="text-xs text-muted-foreground">
                        {lead.country}
                      </p>
                    </td>
                    <td className="p-4">
                      <a
                        dir="ltr"
                        href={`tel:${lead.phone}`}
                        className="whitespace-nowrap"
                      >
                        {lead.phone}
                      </a>
                    </td>
                    <td className="p-4">
                      {lead.interest === "products" ? t.productInterest : lead.interest === "opportunity" ? t.opportunityInterest : t.bothInterests}
                    </td>
                    <td className="p-4">
                      <span className="rounded border border-border px-2 py-1 text-xs">
                        {t[lead.status]}
                      </span>
                    </td>
                    <td className="p-4 whitespace-nowrap">
                      {new Date(lead.created_at).toLocaleDateString(language)}
                    </td>
                    {canDelete && <td className="p-4">
                      <ConfirmedDeleteButton
                        label={t.deleteContact}
                        title={`${t.deleteContactTitle} ${lead.full_name}`}
                        description={t.deleteContactDescription}
                        confirmationLabel={t.confirmDeleteContact}
                        confirmationPhrase={lead.full_name}
                        cancelLabel={t.cancel}
                        onDelete={(confirmation) => deleteContact(lead, confirmation)}
                      />
                    </td>}
                  </tr>
                ))}
          </tbody>
        </table>
        {!loading && !error && !data.length && (
          <div className="space-y-3 p-10 text-center text-muted-foreground">
            <Users className="mx-auto" />
            <p>{t.empty}</p>
          </div>
        )}
      </div>
      <div className="flex items-center justify-between gap-3">
        <button
          className="r-secondary"
          disabled={page <= 1 || loading}
          onClick={() => setPage(page - 1)}
        >
          {t.previous}
        </button>
        <span className="text-sm tabular-nums">
          {page} / {Math.max(1, Math.ceil(total / 25))}
        </span>
        <button
          className="r-secondary"
          disabled={page * 25 >= total || loading}
          onClick={() => setPage(page + 1)}
        >
          {t.next}
        </button>
      </div>
      {selected && (
        <LeadDetails
          lead={selected}
          admin={admin && !limited}
          canWrite={canWrite}
          close={() => setSelected(null)}
          saved={() => {
            setRevision(revision + 1);
            setSelected(null);
          }}
        />
      )}
    </div>
  );
}
function LeadDetails({
  lead,
  admin,
  canWrite,
  close,
  saved,
}: {
  lead: Lead;
  admin: boolean;
  canWrite: boolean;
  close: () => void;
  saved: () => void;
}) {
  const { t, language } = useRecruitmentLanguage();
  const ref = React.useRef<HTMLDialogElement>(null);
  const [status, setStatus] = React.useState(lead.status);
  const [notes, setNotes] = React.useState(lead.notes);
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [correcting, setCorrecting] = React.useState(false);
  React.useEffect(() => {
    ref.current?.showModal();
  }, []);
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canWrite || busy) return;
    setBusy(true);
    try {
      const values = Object.fromEntries(new FormData(e.currentTarget));
      await recruitmentRequest("manage", "PATCH", {
        action: correcting ? "correct" : "follow_up",
        payload: correcting
          ? { id: lead.id, correction: values }
          : { id: lead.id, status, notes },
      });
      saved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "failed");
    } finally {
      setBusy(false);
    }
  }
  async function erase() {
    if (!window.confirm(t.eraseConfirm)) return;
    setBusy(true);
    try {
      await recruitmentRequest("manage", "PATCH", {
        action: "erase",
        payload: { id: lead.id },
      });
      saved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "failed");
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={ref}
      onCancel={close}
      className="m-auto w-[calc(100%-2rem)] max-w-xl rounded-md border border-border bg-card p-6 text-foreground shadow-xl backdrop:bg-black/65"
    >
      <div className="mb-5 flex justify-between gap-3">
        <h2 className="text-xl font-bold">{t.details}</h2>
        <button className="r-icon" aria-label={t.cancel} onClick={close}>
          <X size={18} />
        </button>
      </div>
      <p className="font-semibold">{lead.full_name}</p>
      <p className="mt-2 text-sm text-muted-foreground">
        {lead.city} · {lead.country} ·{" "}
        {new Date(lead.created_at).toLocaleString(language)}
      </p>
      <p className="mt-2 text-sm" dir="ltr">
        {lead.email}
      </p>
      <div className="my-5 flex flex-wrap gap-3">
        <a className="r-secondary" href={`tel:${lead.phone}`}>
          <Phone size={16} />
          {t.call}
        </a>
        <a
          className="r-secondary"
          href={`https://wa.me/${encodeURIComponent(lead.phone.replace(/\D/g, ""))}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <MessageCircle size={16} />
          WhatsApp
        </a>
      </div>
      <form onSubmit={save} className="space-y-4">
        <fieldset disabled={!canWrite || busy} className="space-y-4">
        {correcting ? (
          (["full_name", "phone", "city", "country", "email"] as const).map(
            (key) => (
              <RField key={key} label={t[key]}>
                <input
                  className="r-input"
                  name={key}
                  defaultValue={lead[key] ?? ""}
                  required={key !== "email"}
                  type={key === "email" ? "email" : "text"}
                />
              </RField>
            ),
          )
        ) : (
          <>
            <RField label={t.status}>
              <select
                className="r-input"
                value={status}
                onChange={(e) => setStatus(e.target.value as Lead["status"])}
              >
                {followUpStatuses.map((s) => (
                  <option key={s} value={s}>
                    {t[s]}
                  </option>
                ))}
              </select>
            </RField>
            <RField label={t.notes}>
              <textarea
                className="r-input min-h-28"
                maxLength={5000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </RField>
          </>
        )}
        <RAlert code={error} />
        {canWrite && <RButton type="submit" busy={busy}>
          {t.save}
        </RButton>}
        {admin && (
          <div className="flex flex-wrap gap-3 border-t border-border pt-4">
            <button
              type="button"
              className="r-secondary"
              onClick={() => setCorrecting(!correcting)}
            >
              {correcting ? t.back : t.correct}
            </button>
            <button
              type="button"
              disabled={busy}
              className="r-secondary text-red-600 dark:text-red-300"
              onClick={erase}
            >
              {t.erase}
            </button>
          </div>
        )}
        </fieldset>
      </form>
    </dialog>
  );
}
