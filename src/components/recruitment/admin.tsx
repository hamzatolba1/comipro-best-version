"use client";
import React from "react";
import Link from "next/link";
import { X, ExternalLink, Save, Upload } from "lucide-react";
import { EmailQueue } from "./email-queue";
import { PromotionMediaModeration } from "./promotion-media-manager";
import type { Permission } from "@/lib/auth/permissions";
import { isPlatformAdmin } from "@/lib/auth/roles";
import {
  type Member,
  type RecruitmentSettings,
  settingsSchema,
} from "@/lib/recruitment/domain";
import { defaultSettings } from "@/lib/recruitment/content";
import { LeadWorkspace, type Summary } from "./dashboard";
import { useAuth } from "@/components/auth-provider";
import { ConfirmedDeleteButton } from "@/components/admin/confirmed-delete-button";
import { membershipText } from "@/lib/recruitment/membership";
import { AdminPasswordResetButton } from "@/components/admin/password-reset-manager";
import { adminPasswordText } from "@/i18n/admin-password";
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
  permissions,
  initialTab,
  initialMemberId,
}: {
  initialSettings: RecruitmentSettings;
  configured: boolean;
  permissions: Permission[];
  initialTab?: string;
  initialMemberId?: string;
}) {
  const { language, setLanguage, t } = useRecruitmentLanguage();
  const { canMembershipUpdate, role } = useAuth();
  const required: Record<string, Permission> = { members: "members.read", leads: "members.read", analytics: "members.read", content: "opportunities.manage", audit: "members.read", emailQueue: "email.manage", promotionMedia: "members.read" };
  const available = Object.keys(required).filter((key) =>
    permissions.includes(required[key]) &&
    (key !== "promotionMedia" || isPlatformAdmin(role)),
  );
  const [selection, setTab] = React.useState(initialTab ?? (available.includes("members") ? "members" : available[0]));
  const tab = available.includes(selection) ? selection : available[0];
  return (
    <div
      className="recruitment recruitment-admin space-y-7"
      dir={language === "ar" ? "rtl" : "ltr"}
      lang={language}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-emerald-300">{t.independent}</p>
          <h1 className="mt-2 text-3xl font-bold">{t.networkAdminTitle}</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-white/65">{t.networkAdminDescription}</p>
        </div>
        <div className="flex gap-3">
          {permissions.includes("recruitment.read") && <Link className="r-secondary" href="/admin/recruitment/applications">{{ en: "Job applications", fr: "Candidatures d’emploi", ar: "طلبات التوظيف" }[language]}</Link>}
          <Link className="r-secondary" href="/recrutement">{{ en: "Apply to COMIPRO", fr: "Formulaire de candidature", ar: "الترشح" }[language]}</Link>
          <div className="flex rounded-md border border-border p-1" aria-label={t.language}>
            {(["en", "fr", "ar"] as const).map((lang) => (
              <button key={lang} type="button" className="r-secondary !min-h-9 !border-0 !px-3" aria-pressed={language === lang} onClick={() => setLanguage(lang)}>
                {{ en: "EN", fr: "FR", ar: "العربية" }[lang]}
              </button>
            ))}
          </div>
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
                "promotionMedia",
              ] as const
            ).filter((v) => available.includes(v)).map((v) => (
              <button
                key={v}
                className={`min-h-12 whitespace-nowrap border-b-2 px-4 text-sm font-semibold ${tab === v ? "border-emerald-400 text-emerald-300" : "border-transparent text-white/65"}`}
                onClick={() => setTab(v)}
              >
                  {v === "members"
                    ? t.memberAdmin
                    : v === "promotionMedia"
                      ? language === "ar"
                        ? "وسائط الأعضاء"
                        : language === "en" ? "Member media" : "Médias promotionnels"
                      : t[v]}
              </button>
            ))}
          </nav>
          {tab === "members" && <MemberApplications canWrite={canMembershipUpdate} initialMemberId={initialMemberId} />}
          {tab === "leads" && <LeadWorkspace admin limited={!canMembershipUpdate} canWrite={canMembershipUpdate} initialMemberId={initialMemberId} />}
          {tab === "content" && (
            <ContentEditor initial={initialSettings} />
          )}{" "}
          {tab === "analytics" && <RecruitmentAnalytics />}
          {tab === "audit" && <AuditHistory />}
          {tab === "emailQueue" && <EmailQueue />}
          {tab === "promotionMedia" && <PromotionMediaModeration />}
        </>
      )}
    </div>
  );
}
export function MembershipApprovals() {
  const { language } = useRecruitmentLanguage();
  const text = membershipText[language];
  return (
    <div className="recruitment recruitment-admin space-y-6" dir={language === "ar" ? "rtl" : "ltr"} lang={language}>
      <header className="space-y-2">
        <p className="text-sm font-semibold text-emerald-300">{text.title}</p>
        <h1 className="text-3xl font-bold">{text.approvalTitle}</h1>
        <p className="max-w-3xl text-sm leading-6 text-white/65">{text.approvalDescription}</p>
      </header>
      <MemberApplications canWrite initialStatus="pending" />
    </div>
  );
}

function MemberApplications({ canWrite, initialStatus, initialMemberId }: { canWrite: boolean; initialStatus?: Member["status"]; initialMemberId?: string }) {
  const { t, language } = useRecruitmentLanguage();
  const { role } = useAuth();
  const deleteCopy = language === "ar"
    ? { label: "حذف الحساب", title: "حذف حساب العضو نهائيًا؟", description: "سيؤدي ذلك إلى حذف تسجيل الدخول والبيانات المرتبطة به نهائيًا. اكتب البريد الإلكتروني للعضو للتأكيد. إذا كانت هناك جهات إحالة مرتبطة، احذفها أو احتفظ بالحساب عبر الحظر.", confirm: "البريد الإلكتروني للعضو", cancel: "إلغاء", records: "جهات الإحالة" }
    : language === "fr"
      ? { label: "Supprimer le compte", title: "Supprimer définitivement le compte membre ?", description: "Cette action supprime définitivement la connexion et les données associées. Saisissez l’e-mail du membre pour confirmer. Si des contacts de parrainage sont liés, supprimez-les d’abord ou bloquez le compte pour conserver son historique.", confirm: "E-mail du membre", cancel: "Annuler", records: "Contacts de parrainage" }
      : { label: "Delete account", title: "Permanently delete this member account?", description: "This permanently removes the login and associated data. Type the member email to confirm. If referral contacts are linked, erase them first or block the account to preserve its history.", confirm: "Member email", cancel: "Cancel", records: "Referral contacts" };
  const [items, setItems] = React.useState<Member[]>([]);
  const [total, setTotal] = React.useState(0);
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const [memberStatus] = React.useState<Member["status"] | "">(initialStatus ?? "");
  const [error, setError] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [selected, setSelected] = React.useState<Member | null>(null);
  const [revision, setRevision] = React.useState(0);
  const canDelete = role === "super_admin";
  React.useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      recruitmentRequest(
        `manage?${new URLSearchParams({ admin: "true", view: "members", page: String(page), search, ...(initialMemberId ? { member: initialMemberId } : {}), ...(memberStatus ? { member_status: memberStatus } : {}) })}`,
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
  }, [page, search, memberStatus, revision, initialMemberId]);
  async function deleteMember(member: Member, confirmation: string) {
    const response = await fetch("/api/admin/users", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: member.user_id, confirmation }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not delete the account.");
    setRevision((value) => value + 1);
  }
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
                  {m.membership_number ?? "-"}
                </td>
                <td className="p-4" dir="ltr">
                  {m.phone}
                </td>
                <td className="p-4">{t[m.status]}</td>
                <td className="p-4">
                  {new Date(m.created_at).toLocaleDateString()}
                </td>
                <td className="p-4">
                  <div className="flex flex-wrap gap-2">
                    <Link className="r-secondary" href={`/admin/recruitment?tab=leads&member=${encodeURIComponent(m.user_id)}`}>
                      {deleteCopy.records}
                    </Link>
                    <button
                      className="r-secondary"
                      disabled={!canWrite}
                      onClick={() => setSelected(m)}
                    >
                      {t.decision}
                    </button>
                    {canDelete && <ConfirmedDeleteButton
                      label={deleteCopy.label}
                      title={`${deleteCopy.title} ${m.full_name}`}
                      description={deleteCopy.description}
                      confirmationLabel={deleteCopy.confirm}
                      confirmationPhrase={m.email}
                      cancelLabel={deleteCopy.cancel}
                      onDelete={(confirmation) => deleteMember(m, confirmation)}
                    />}
                    {canDelete && <AdminPasswordResetButton userId={m.user_id} name={m.full_name} email={m.email} role="client" accountType={adminPasswordText[language].referralMember} />}
                  </div>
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
        {!loading && !error && !items.length && (
          <p className="p-8 text-white/60">
            {initialStatus === "pending" ? membershipText[language].approvalEmpty : t.empty}
          </p>
        )}
      </div>
      {initialStatus === "pending" && !loading && !error && !items.length && (
        <Link className="r-secondary inline-flex" href="/recruitment/register">
          {membershipText[language].approvalCta}
        </Link>
      )}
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
      {selected && canWrite && (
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
  const { t, language } = useRecruitmentLanguage();
  const approvalText = membershipText[language];
  const ref = React.useRef<HTMLDialogElement>(null);
  const [status, setStatus] = React.useState<Member["status"]>(
    member.status === "pending" ? "active" : member.status,
  );
  const [note, setNote] = React.useState("");
  const [membershipNumber, setMembershipNumber] = React.useState(member.membership_number ?? "");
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
        payload: { user_id: member.user_id, expected_status: member.status, status, note, verified, membership_number: membershipNumber },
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
        {t.membership_number}: {member.membership_number ?? "-"}
      </p>
      <form onSubmit={submit} className="space-y-5">
        {status === "active" && (
          <>
            <p className="text-sm text-muted-foreground">{approvalText.assignNumber}</p>
            <RField label={t.membership_number}>
              <input
                className="r-input"
                value={membershipNumber}
                onChange={(event) => setMembershipNumber(event.target.value.toUpperCase())}
                required
                minLength={3}
                maxLength={40}
                pattern="[A-Z0-9-]{3,40}"
                dir="ltr"
              />
            </RField>
          </>
        )}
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
  const [content, setContent] = React.useState<RecruitmentSettings>(() => ({
    ...defaultSettings,
    ...initial,
    headline: { ...defaultSettings.headline, ...initial.headline },
    description: { ...defaultSettings.description, ...initial.description },
    question: { ...defaultSettings.question, ...initial.question },
    cta: { ...defaultSettings.cta, ...initial.cta },
    thanks: { ...defaultSettings.thanks, ...initial.thanks },
    consent: { ...defaultSettings.consent, ...initial.consent },
    privacy: { ...defaultSettings.privacy, ...initial.privacy },
    options: {
      products: { ...defaultSettings.options.products, ...initial.options.products },
      opportunity: { ...defaultSettings.options.opportunity, ...initial.options.opportunity },
      both: { ...defaultSettings.options.both, ...initial.options.both },
    },
  }));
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
              required={key !== "image_url"}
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
          <div className="grid gap-5 lg:grid-cols-3">
            {(["en", "fr", "ar"] as const).map((lang) => (
              <RField key={lang} label={{ en: "English", fr: "Français", ar: "العربية" }[lang]}>
                <textarea
                  className="r-input min-h-28"
                  required
                  maxLength={3000}
                  dir={lang === "ar" ? "rtl" : "ltr"}
                  value={content[key][lang] ?? ""}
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
          <div className="grid gap-5 lg:grid-cols-3">
            {(["en", "fr", "ar"] as const).map((lang) => (
              <RField key={lang} label={{ en: "English", fr: "Français", ar: "العربية" }[lang]}>
                <input
                  className="r-input"
                  required
                  maxLength={3000}
                  dir={lang === "ar" ? "rtl" : "ltr"}
                  value={content.options[key][lang] ?? ""}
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
