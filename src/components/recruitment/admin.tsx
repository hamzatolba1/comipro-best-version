"use client";
import React from "react";
import Link from "next/link";
import { X, ExternalLink, Save, Mail, Upload } from "lucide-react";
import {
  type Member,
  type RecruitmentSettings,
  settingsSchema,
} from "@/lib/recruitment/domain";
import { LeadWorkspace, type Summary } from "./dashboard";
import {
  RAlert,
  RButton,
  RField,
  recruitmentRequest,
  useRecruitmentLanguage,
} from "./shared";

export function RecruitmentAdmin({
  initialSettings,
  configured,
}: {
  initialSettings: RecruitmentSettings;
  configured: boolean;
}) {
  const { language, setLanguage, t } = useRecruitmentLanguage();
  const [tab, setTab] = React.useState("members");
  return (
    <div
      className="recruitment recruitment-admin space-y-7"
      dir={language === "ar" ? "rtl" : "ltr"}
      lang={language}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-emerald-300">{t.independent}</p>
          <h1 className="mt-2 text-3xl font-bold">
            {initialSettings.platform_name}
          </h1>
        </div>
        <div className="flex gap-3">
          <Link className="r-secondary" href="/admin/recruitment/applications">Candidatures publiques</Link>
          <button
            className="r-secondary"
            onClick={() => setLanguage(language === "ar" ? "fr" : "ar")}
          >
            {language === "ar" ? "FR" : "العربية"}
          </button>
          <a
            href="/recruitment"
            className="r-secondary"
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink size={16} />
            {t.members}
          </a>
        </div>
      </div>
      {!configured ? (
        <RAlert code="setup" />
      ) : (
        <>
          <nav
            aria-label={t.members}
            className="flex overflow-x-auto border-b border-border"
          >
            {(
              [
                "members",
                "leads",
                "analytics",
                "content",
                "audit",
                "emailQueue",
              ] as const
            ).map((v) => (
              <button
                key={v}
                className={`min-h-12 whitespace-nowrap border-b-2 px-4 text-sm font-semibold ${tab === v ? "border-emerald-400 text-emerald-300" : "border-transparent text-white/65"}`}
                onClick={() => setTab(v)}
              >
                {v === "members" ? t.memberAdmin : t[v]}
              </button>
            ))}
          </nav>
          {tab === "members" && <MemberApplications />}
          {tab === "leads" && <LeadWorkspace admin />}
          {tab === "content" && (
            <ContentEditor initial={initialSettings} />
          )}{" "}
          {tab === "analytics" && <RecruitmentAnalytics />}
          {tab === "audit" && <AuditHistory />}
          {tab === "emailQueue" && <EmailQueue />}
        </>
      )}
    </div>
  );
}
function MemberApplications() {
  const { t } = useRecruitmentLanguage();
  const [items, setItems] = React.useState<Member[]>([]);
  const [total, setTotal] = React.useState(0);
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const [error, setError] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [selected, setSelected] = React.useState<Member | null>(null);
  const [revision, setRevision] = React.useState(0);
  React.useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      recruitmentRequest(
        `manage?${new URLSearchParams({ admin: "true", view: "members", page: String(page), search })}`,
      )
        .then((d) => {
          if (active) {
            setItems(d.items);
            setTotal(d.total);
            setError("");
          }
        })
        .catch((e) => {
          if (active) setError(e.message);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [page, search, revision]);
  return (
    <div className="space-y-5">
      <input
        className="r-input max-w-md"
        placeholder={t.search}
        aria-label={t.search}
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setPage(1);
        }}
      />
      <RAlert code={error} />
      <div className="overflow-x-auto rounded-md border border-border">
        <table className="w-full min-w-[820px] text-sm">
          <thead className="bg-white/5">
            <tr>
              {[
                t.full_name,
                t.membership_number,
                t.phone,
                t.status,
                t.date,
                t.decision,
              ].map((v, i) => (
                <th key={i} className="p-4 text-start">
                  {v}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((m) => (
              <tr key={m.user_id} className="border-t border-border">
                <td className="p-4 font-semibold">
                  {m.full_name}
                  <p className="mt-1 text-xs font-normal text-white/60">
                    @{m.username} · {m.email}
                  </p>
                  <p className="text-xs font-normal text-white/60">{m.city}</p>
                </td>
                <td className="p-4" dir="ltr">
                  {m.membership_number}
                </td>
                <td className="p-4" dir="ltr">
                  {m.phone}
                </td>
                <td className="p-4">{t[m.status]}</td>
                <td className="p-4">
                  {new Date(m.created_at).toLocaleDateString()}
                </td>
                <td className="p-4">
                  <button
                    className="r-secondary"
                    onClick={() => setSelected(m)}
                  >
                    {t.decision}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {loading && (
          <p role="status" className="p-6">
            {t.loading}
          </p>
        )}
        {!loading && !items.length && (
          <p className="p-8 text-white/60">{t.empty}</p>
        )}
      </div>
      <div className="flex justify-between">
        <button
          className="r-secondary"
          disabled={page === 1 || loading}
          onClick={() => setPage(page - 1)}
        >
          {t.previous}
        </button>
        <span>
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
        <MemberDecision
          member={selected}
          close={() => setSelected(null)}
          saved={() => {
            setSelected(null);
            setRevision(revision + 1);
          }}
        />
      )}
    </div>
  );
}
function MemberDecision({
  member,
  close,
  saved,
}: {
  member: Member;
  close: () => void;
  saved: () => void;
}) {
  const { t } = useRecruitmentLanguage();
  const ref = React.useRef<HTMLDialogElement>(null);
  const [status, setStatus] = React.useState<Member["status"]>(
    member.status === "pending" ? "active" : member.status,
  );
  const [note, setNote] = React.useState("");
  const [verified, setVerified] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  React.useEffect(() => {
    ref.current?.showModal();
  }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await recruitmentRequest("manage", "PATCH", {
        action: "review",
        payload: { user_id: member.user_id, status, note, verified },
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
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-md border border-border bg-card p-6 text-foreground backdrop:bg-black/65"
    >
      <div className="mb-5 flex justify-between">
        <h2 className="text-xl font-bold">{member.full_name}</h2>
        <button className="r-icon" aria-label={t.cancel} onClick={close}>
          <X size={18} />
        </button>
      </div>
      <p className="mb-5 text-sm">
        {t.membership_number}: {member.membership_number}
      </p>
      <form onSubmit={submit} className="space-y-5">
        <RField label={t.status}>
          <select
            className="r-input"
            value={status}
            onChange={(e) => setStatus(e.target.value as Member["status"])}
          >
            {(["active", "rejected", "suspended", "pending"] as const).map(
              (s) => (
                <option key={s} value={s}>
                  {t[s]}
                </option>
              ),
            )}
          </select>
        </RField>
        <RField label={t.decision}>
          <textarea
            className="r-input"
            required
            minLength={3}
            maxLength={2000}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </RField>
        {status === "active" && (
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              required
              checked={verified}
              onChange={(e) => setVerified(e.target.checked)}
              className="mt-1 size-5"
            />
            {t.verified}
          </label>
        )}
        <RAlert code={error} />
        <RButton type="submit" busy={busy}>
          {t.save}
        </RButton>
      </form>
    </dialog>
  );
}
function ContentEditor({ initial }: { initial: RecruitmentSettings }) {
  const { t } = useRecruitmentLanguage();
  const [content, setContent] = React.useState(initial);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");
  async function upload(file?: File) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/recruitment/media", {
        method: "POST",
        body,
        signal: AbortSignal.timeout(30000),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setContent((previous) => ({ ...previous, image_url: result.url }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "failed");
    } finally {
      setBusy(false);
    }
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      settingsSchema.parse(content);
      await recruitmentRequest("manage", "PATCH", {
        action: "settings",
        payload: content,
      });
      setNotice("success");
    } catch (e) {
      setError(
        e instanceof Error && e.name !== "ZodError" ? e.message : "invalid",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={save} className="space-y-8">
      <div className="grid gap-5 lg:grid-cols-2">
        {(
          [
            "platform_name",
            "video_url",
            "image_url",
            "privacy_contact",
            "consent_version",
          ] as const
        ).map((key) => (
          <RField key={key} label={t[key]}>
            <input
              className="r-input"
              value={content[key]}
              type={
                key === "privacy_contact"
                  ? "email"
                  : key.endsWith("url")
                    ? "url"
                    : "text"
              }
              required={key !== "image_url" && key !== "video_url"}
              onChange={(e) =>
                setContent({ ...content, [key]: e.target.value })
              }
            />
          </RField>
        ))}
        <RField label={t.viewing_threshold}>
          <input
            className="r-input"
            type="number"
            min={0}
            max={100}
            value={content.viewing_threshold}
            onChange={(e) =>
              setContent({
                ...content,
                viewing_threshold: Number(e.target.value),
              })
            }
          />
        </RField>
      </div>
      <label className="r-secondary cursor-pointer">
        <Upload size={16} />
        {t.image_url}
        <input
          className="sr-only"
          aria-label={t.image_url}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          disabled={busy}
          onChange={(e) => upload(e.target.files?.[0])}
        />
      </label>
      <div className="flex flex-wrap gap-6">
        {(["published", "allow_fallback"] as const).map((key) => (
          <label className="flex items-center gap-3 text-sm" key={key}>
            <input
              type="checkbox"
              className="size-5"
              checked={content[key]}
              onChange={(e) =>
                setContent({ ...content, [key]: e.target.checked })
              }
            />
            {t[key]}
          </label>
        ))}
      </div>
      {(
        [
          "headline",
          "description",
          "question",
          "cta",
          "thanks",
          "consent",
          "privacy",
        ] as const
      ).map((key) => (
        <fieldset key={key} className="border-t border-border pt-6">
          <legend className="px-2 text-base font-semibold">{t[key]}</legend>
          <div className="grid gap-5 lg:grid-cols-2">
            {(["fr", "ar"] as const).map((lang) => (
              <RField key={lang} label={lang === "ar" ? "العربية" : "Français"}>
                <textarea
                  className="r-input min-h-28"
                  required
                  maxLength={3000}
                  dir={lang === "ar" ? "rtl" : "ltr"}
                  value={content[key][lang]}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      [key]: { ...content[key], [lang]: e.target.value },
                    })
                  }
                />
              </RField>
            ))}
          </div>
        </fieldset>
      ))}
      {(["products", "opportunity", "both"] as const).map((key) => (
        <fieldset key={key} className="border-t border-border pt-6">
          <legend className="px-2">{content.options[key].fr}</legend>
          <div className="grid gap-5 lg:grid-cols-2">
            {(["fr", "ar"] as const).map((lang) => (
              <RField key={lang} label={lang === "ar" ? "العربية" : "Français"}>
                <input
                  className="r-input"
                  required
                  maxLength={3000}
                  dir={lang === "ar" ? "rtl" : "ltr"}
                  value={content.options[key][lang]}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      options: {
                        ...content.options,
                        [key]: {
                          ...content.options[key],
                          [lang]: e.target.value,
                        },
                      },
                    })
                  }
                />
              </RField>
            ))}
          </div>
        </fieldset>
      ))}
      <RAlert code={error} />
      <RAlert code={notice} success />
      <RButton type="submit" busy={busy}>
        <Save size={16} />
        {t.save}
      </RButton>
    </form>
  );
}
function RecruitmentAnalytics() {
  const { t } = useRecruitmentLanguage();
  const [summary, setSummary] = React.useState<Summary | null>(null);
  const [error, setError] = React.useState("");
  const [since, setSince] = React.useState(() =>
    new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10),
  );
  const [until, setUntil] = React.useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  React.useEffect(() => {
    let active = true;
    recruitmentRequest(
      `manage?${new URLSearchParams({ admin: "true", view: "summary", since: `${since}T00:00:00Z`, until: new Date(new Date(`${until}T00:00:00Z`).getTime() + 86400000).toISOString() })}`,
    )
      .then((d) => {
        if (active) {
          setSummary(d.summary);
          setError("");
        }
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [since, until]);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-4">
        <RField label={t.from}>
          <input
            type="date"
            className="r-input"
            value={since}
            onChange={(e) => {
              if (e.target.value) setSince(e.target.value);
            }}
          />
        </RField>
        <RField label={t.to}>
          <input
            type="date"
            className="r-input"
            value={until}
            onChange={(e) => {
              if (e.target.value) setUntil(e.target.value);
            }}
          />
        </RField>
      </div>
      <RAlert code={error} />
      {!summary ? (
        <p role="status">{t.loading}</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-8 border-y border-border py-6">
            <p>
              {t.total}{" "}
              <strong className="ms-3 text-3xl">{summary.total}</strong>
            </p>
            <p>
              {t.membersTotal}{" "}
              <strong className="ms-3 text-3xl">
                {summary.active_members}
              </strong>
            </p>
          </div>
          <div className="grid gap-8 lg:grid-cols-2">
            {(
              [
                "interest",
                "status",
                "city",
                "country",
                "member",
                "daily",
              ] as const
            ).map((key) => (
              <section
                key={key}
                className="min-w-0 border-t border-border pt-4"
              >
                <h2 className="mb-5 font-bold">
                  {key === "daily" ? t.date : t[key]}
                </h2>
                {summary[key].length ? (
                  summary[key].map((row, index) => (
                    <div key={index} className="mb-4">
                      <div className="mb-2 flex justify-between gap-3 text-sm">
                        <span className="break-words">
                          {t[row.label as keyof typeof t] ?? row.label}
                        </span>
                        <span className="tabular-nums">{row.total}</span>
                      </div>
                      <div className="h-2 bg-white/5">
                        <div
                          className="h-full bg-emerald-400"
                          style={{
                            width: `${Math.max(2, (row.total / Math.max(...summary[key].map((r) => r.total))) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-white/60">{t.empty}</p>
                )}
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
function AuditHistory() {
  const { t } = useRecruitmentLanguage();
  const [items, setItems] = React.useState<
    {
      id: string;
      action: string;
      actor_id: string;
      created_at: string;
      metadata: Record<string, unknown>;
    }[]
  >([]);
  const [page, setPage] = React.useState(1);
  const [total, setTotal] = React.useState(0);
  const [error, setError] = React.useState("");
  React.useEffect(() => {
    let active = true;
    recruitmentRequest(`manage?admin=true&view=audit&page=${page}`)
      .then((d) => {
        if (active) {
          setItems(d.items);
          setTotal(d.total);
        }
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [page]);
  return (
    <div className="space-y-5">
      <RAlert code={error} />
      {items.map((row) => (
        <div key={row.id} className="border-b border-border pb-4">
          <p className="font-semibold">{row.action}</p>
          <p className="mt-2 break-all text-xs text-white/60">
            {row.actor_id} · {new Date(row.created_at).toLocaleString()}
          </p>
          {typeof row.metadata.note === "string" && (
            <p className="mt-3 text-sm">{row.metadata.note}</p>
          )}
        </div>
      ))}
      {!items.length && !error && <p>{t.empty}</p>}
      <div className="flex justify-between">
        <button
          className="r-secondary"
          disabled={page === 1}
          onClick={() => setPage(page - 1)}
        >
          {t.previous}
        </button>
        <span>
          {page} / {Math.max(1, Math.ceil(total / 25))}
        </span>
        <button
          className="r-secondary"
          disabled={page * 25 >= total}
          onClick={() => setPage(page + 1)}
        >
          {t.next}
        </button>
      </div>
    </div>
  );
}
function EmailQueue() {
  const { t } = useRecruitmentLanguage();
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [sent, setSent] = React.useState<number | null>(null);
  async function process() {
    setBusy(true);
    setError("");
    try {
      const result = await recruitmentRequest("email", "POST", {});
      setSent(result.sent);
    } catch (e) {
      setError(e instanceof Error ? e.message : "failed");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-5">
      <RAlert code={error} />
      <RButton busy={busy} onClick={process}>
        <Mail size={16} />
        {t.emailQueue}
      </RButton>
      {sent !== null && (
        <p role="status">
          {t.success} {sent}
        </p>
      )}
    </div>
  );
}
