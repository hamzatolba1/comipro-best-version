"use client";
import React from "react";
import Link from "next/link";
import {
  Search,
  RefreshCw,
  X,
  Save,
  LoaderCircle,
  Phone,
  Mail,
  ExternalLink,
} from "lucide-react";
import {
  applicationStatuses,
  applicationCategories,
  type Application,
} from "@/lib/recruitment/applications";
import { recruitmentRequest, useRecruitmentLanguage } from "./shared";
import { candidateAdminCopy } from "@/lib/recruitment/candidate-admin-copy";
import { careerCopy } from "@/lib/recruitment/career-copy";
import { useRealtimeRefresh } from "@/lib/realtime/use-realtime-refresh";
import { useAuth } from "@/components/auth-provider";
import { ConfirmedDeleteButton } from "@/components/admin/confirmed-delete-button";

type History = {
  id: number;
  actor_id: string | null;
  old_status: Application["status"] | null;
  new_status: Application["status"];
  notes_changed: boolean;
  created_at: string;
};
type Results = {
  items: Application[];
  total: number;
  summary: Record<Application["status"], number>;
  recent: number;
};
const date = (v: string, language: "en" | "fr" | "ar") =>
  new Intl.DateTimeFormat(language, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Casablanca",
  }).format(new Date(v));
const errorText = (code: string, language: "en" | "fr" | "ar") => {
  const errors = candidateAdminCopy[language].errors;
  return errors[code as keyof typeof errors] ?? errors.failed;
};

export function CandidateWorkspace({ embedded = false }: { embedded?: boolean }) {
  const { language } = useRecruitmentLanguage();
  const t = candidateAdminCopy[language];
  const statusLabels = t.statuses;
  const categoryLabels = careerCopy[language].categories;
  const { canRecruitment, canRecruitmentUpdate, role } = useAuth();
  const [filters, setFilters] = React.useState({
    search: "",
    status: "",
    category: "",
    since: "",
    until: "",
    sort: "newest",
  });
  const [page, setPage] = React.useState(1);
  const [revision, refresh] = React.useReducer((v) => v + 1, 0);
  const [results, setResults] = React.useState<Results | null>(null);
  const [busy, setBusy] = React.useState(true);
  const [error, setError] = React.useState("");
  const [selected, setSelected] = React.useState("");
  useRealtimeRefresh("candidate-workspace", [{ table: "recruitment_applications" }], async () => refresh(), canRecruitment);
  React.useEffect(() => {
    let active = true;
    const parameters = new URLSearchParams({
      page: String(page),
      sort: filters.sort,
    });
    for (const key of ["search", "status", "category"] as const)
      if (filters[key]) parameters.set(key, filters[key]);
    if (filters.since)
      parameters.set(
        "since",
        new Date(`${filters.since}T00:00:00Z`).toISOString(),
      );
    if (filters.until)
      parameters.set(
        "until",
        new Date(
          Date.parse(`${filters.until}T00:00:00Z`) + 86400000,
        ).toISOString(),
      );
    recruitmentRequest(`applications?${parameters}`)
      .then((data) => {
        if (active) {
          setResults(data);
          setError("");
          if (page > Math.max(1, Math.ceil(data.total / 25))) setPage(Math.max(1, Math.ceil(data.total / 25)));
        }
      })
      .catch((e) => {
        if (active) { setError(e.message); setResults(null); setSelected(""); }
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [filters, page, revision]);
  function reload() {
    setBusy(true);
    refresh();
  }
  async function deleteCandidate(id: string) {
    const response = await fetch("/api/recruitment/applications", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, confirmation: "DELETE" }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || t.errors.failed);
    reload();
  }
  function filter(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    setBusy(true);
    setPage(1);
    setFilters({
      search: String(f.get("search") ?? ""),
      status: String(f.get("status") ?? ""),
      category: String(f.get("category") ?? ""),
      since: String(f.get("since") ?? ""),
      until: String(f.get("until") ?? ""),
      sort: String(f.get("sort") ?? "newest"),
    });
  }
  return (
    <div lang={language} dir={language === "ar" ? "rtl" : "ltr"} className="recruitment recruitment-admin space-y-7">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-emerald-300">{t.applications}</p>
          {embedded ? <h2 className="mt-2 text-xl font-bold">{t.title}</h2> : <h1 className="mt-2 text-3xl font-bold">{t.title}</h1>}
          <p className="mt-2 text-sm text-muted-foreground">
            {t.description}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/recrutement" target="_blank" className="r-secondary">
            <ExternalLink size={16} />
            {t.publicForm}
          </Link>
          <button
            onClick={reload}
            className="r-icon"
            title={t.refresh}
            aria-label={t.refresh}
          >
            <RefreshCw size={18} />
          </button>
        </div>
      </header>
      {results && (
        <dl className="grid grid-cols-2 gap-5 border-y border-border py-6 sm:grid-cols-4 lg:grid-cols-7">
          {[
            [
              t.total,
              Object.values(results.summary).reduce((a, b) => a + b, 0),
            ],
            ...applicationStatuses.map((v) => [
              statusLabels[v],
              results.summary[v],
            ]),
            [t.recent, results.recent],
          ].map(([label, value]) => (
            <div key={String(label)}>
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="mt-2 text-2xl font-bold">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      <form
        onSubmit={filter}
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        <label className="grid gap-2 text-sm">
          {t.searchField}
          <input name="search" className="r-input" maxLength={100} />
        </label>
        <label className="grid gap-2 text-sm">
          {t.status}
          <select className="r-input" name="status">
            <option value="">{t.allStatuses}</option>
            {applicationStatuses.map((v) => (
              <option key={v} value={v}>
                {statusLabels[v]}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-2 text-sm">
          {t.category}
          <select className="r-input" name="category">
            <option value="">{t.allCategories}</option>
            {applicationCategories.map((v) => (
              <option key={v} value={v}>
                {categoryLabels[v]}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-2 text-sm">
          {t.sort}
          <select className="r-input" name="sort">
            <option value="newest">{t.newest}</option>
            <option value="oldest">{t.oldest}</option>
            <option value="name">{t.nameSort}</option>
          </select>
        </label>
        <label className="grid gap-2 text-sm">
          {t.since}
          <input className="r-input" name="since" type="date" />
        </label>
        <label className="grid gap-2 text-sm">
          {t.until}
          <input className="r-input" name="until" type="date" />
        </label>
        <button className="r-button self-end justify-center" type="submit">
          <Search size={18} />
          {t.search}
        </button>
      </form>
      {error && (
        <p
          role="alert"
          className="rounded-md border border-red-400/30 p-4 text-sm"
        >
          {errorText(error, language)}
        </p>
      )}
      {busy ? (
        <div
          role="status"
          className="flex min-h-40 items-center justify-center gap-3"
        >
          <LoaderCircle size={20} className="animate-spin" />
          {t.loading}
        </div>
      ) : (
        !error &&
        results && (
          <>
            {results.items.length === 0 ? (
              <p className="border-y border-border py-12 text-center text-muted-foreground">
                {t.empty}
              </p>
            ) : (
              <div className="max-w-full overflow-x-auto">
                <table className={`w-full ${role === "super_admin" ? "min-w-[1080px]" : "min-w-[860px]"} text-start text-sm`}>
                  <caption className="sr-only">{t.applications}</caption>
                  <thead className="border-y border-border text-muted-foreground">
                    <tr>
                      {[
                        t.candidate,
                        t.contacts,
                        t.city,
                        t.category,
                        t.date,
                        t.status,
                        t.actions,
                      ].map((v) => (
                        <th key={v} className="p-3 text-start font-medium">
                          {v}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {results.items.map((item) => (
                      <tr key={item.id} className="border-b border-border">
                        <td className="max-w-48 break-words p-3 font-semibold">
                          {item.full_name}
                        </td>
                        <td className="max-w-60 break-all p-3">
                          <a
                            className="block underline"
                            href={`tel:${item.phone}`}
                          >
                            <bdi dir="ltr">{item.phone}</bdi>
                          </a>
                          {item.email && (
                            <a
                              className="mt-1 block text-muted-foreground underline"
                              href={`mailto:${item.email}`}
                            >
                              <bdi dir="ltr">{item.email}</bdi>
                            </a>
                          )}
                        </td>
                        <td className="p-3">{item.city}</td>
                        <td className="p-3">{categoryLabels[item.category]}</td>
                        <td className="p-3 whitespace-nowrap">
                          {date(item.created_at, language)}
                        </td>
                        <td className="p-3">{statusLabels[item.status]}</td>
                        <td className="p-3">
                          <div className="flex flex-wrap gap-2">
                            <button
                              className="r-secondary"
                              onClick={() => setSelected(item.id)}
                            >
                              {t.open}
                            </button>
                            {role === "super_admin" && <ConfirmedDeleteButton
                              label={t.delete}
                              title={`${t.deleteTitle} ${item.full_name}`}
                              description={t.deleteDescription}
                              confirmationLabel={t.deleteConfirm}
                              confirmationPhrase="DELETE"
                              cancelLabel={t.cancel}
                              onDelete={() => deleteCandidate(item.id)}
                            />}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <p>
                {results.total} {t.results} · {t.page} {page} /{" "}
                {Math.max(1, Math.ceil(results.total / 25))}
              </p>
              <div className="flex gap-2">
                <button
                  className="r-secondary"
                  disabled={page === 1}
                  onClick={() => {
                    setBusy(true);
                    setPage((v) => v - 1);
                  }}
                >
                  {t.previous}
                </button>
                <button
                  className="r-secondary"
                  disabled={page * 25 >= results.total}
                  onClick={() => {
                    setBusy(true);
                    setPage((v) => v + 1);
                  }}
                >
                  {t.next}
                </button>
              </div>
            </div>
          </>
        )
      )}
      {selected && (
        <CandidateDetail
          id={selected}
          canEdit={canRecruitmentUpdate}
          close={() => setSelected("")}
          saved={reload}
        />
      )}
    </div>
  );
}

function CandidateDetail({
  id,
  canEdit,
  close,
  saved,
}: {
  id: string;
  canEdit: boolean;
  close: () => void;
  saved: () => void;
}) {
  const { language } = useRecruitmentLanguage();
  const t = candidateAdminCopy[language];
  const statusLabels = t.statuses;
  const categoryLabels = careerCopy[language].categories;
  const dialog = React.useRef<HTMLDialogElement>(null);
  const [item, setItem] = React.useState<Application | null>(null);
  const [history, setHistory] = React.useState<History[]>([]);
  const [status, setStatus] = React.useState<Application["status"]>("new");
  const [notes, setNotes] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");
  React.useEffect(() => {
    let active = true;
    dialog.current?.showModal();
    recruitmentRequest(`applications?id=${id}`)
      .then((data) => {
        if (active) {
          setItem(data.application);
          setHistory(data.history);
          setStatus(data.application.status);
          setNotes(data.application.notes);
        }
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [id]);
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!item || busy || !canEdit) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await recruitmentRequest("applications", "PATCH", {
        id,
        expected_status: item.status,
        status,
        notes,
      });
      const data = await recruitmentRequest(`applications?id=${id}`);
      setItem(data.application);
      setHistory(data.history);
      setNotice("saved");
      saved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "failed");
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      dir={language === "ar" ? "rtl" : "ltr"}
      aria-labelledby="candidate-detail-title"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto rounded-md border border-border bg-card p-5 text-foreground backdrop:bg-black/70 sm:p-8"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 id="candidate-detail-title" className="text-xl font-bold">{t.detail}</h2>
        <button
          className="r-icon"
          title={t.close}
          aria-label={t.close}
          onClick={close}
        >
          <X size={18} />
        </button>
      </div>
      {error && (
        <p role="alert" className="my-5 text-sm text-red-300">
          {errorText(error, language)}
        </p>
      )}
      {notice && (
        <p role="status" className="my-5 text-sm text-emerald-300">
          {t.saved}
        </p>
      )}
      {!item && !error && (
        <p role="status" className="py-12">
          {t.loading}
        </p>
      )}
      {item && (
        <div className="mt-6 space-y-7">
          <section>
            <h3 className="font-semibold">{t.candidateContact}</h3>
            <p className="mt-3 text-lg font-bold break-words">
              {item.full_name}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {item.city} · {categoryLabels[item.category]}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a href={`tel:${item.phone}`} className="r-secondary">
                <Phone size={16} />
                <bdi dir="ltr">{item.phone}</bdi>
              </a>
              {item.email && (
                <a
                  href={`mailto:${item.email}`}
                  className="r-secondary max-w-full break-all"
                >
                  <Mail size={16} />
                  <bdi dir="ltr">{item.email}</bdi>
                </a>
              )}
            </div>
          </section>
          <section className="border-t border-border pt-5">
            <h3 className="font-semibold">{t.experience}</h3>
            <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed">
              {item.experience || t.absent}
            </p>
            <h3 className="mt-5 font-semibold">{t.motivation}</h3>
            <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed">
              {item.motivation || t.absent}
            </p>
            <p className="mt-5 break-all text-xs text-muted-foreground">
              {t.reference} : <bdi dir="ltr">{item.id}</bdi> · {t.received} {date(item.created_at, language)}
              <br />{t.updated} : {date(item.updated_at, language)}
            </p>
          </section>
          {canEdit ? <form
            onSubmit={save}
            className="grid gap-4 border-t border-border pt-5"
          >
            <h3 className="font-semibold">{t.management}</h3>
            <label className="grid gap-2 text-sm">
              {t.status}
              <select
                className="r-input"
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as Application["status"])
                }
              >
                {applicationStatuses.map((v) => (
                  <option value={v} key={v}>
                    {statusLabels[v]}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-2 text-sm">
              {t.notes}
              <textarea
                className="r-input"
                rows={4}
                maxLength={5000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </label>
            <button type="submit" className="r-button" disabled={busy}>
              {busy ? (
                <LoaderCircle size={18} className="animate-spin" />
              ) : (
                <Save size={18} />
              )}
              {t.save}
            </button>
          </form> : <p className="border-t border-border pt-5 text-sm text-muted-foreground">{t.readOnly} · {statusLabels[item.status]}<br />{item.notes}</p>}
          <section className="border-t border-border pt-5">
            <h3 className="font-semibold">{t.history}</h3>
            <ol className="mt-4 space-y-4">
              {history.map((v) => (
                <li
                  key={v.id}
                  className="border-s-2 border-corporate-green ps-4 text-sm"
                >
                  <p>
                    {v.old_status
                      ? `${statusLabels[v.old_status]} → `
                      : `${t.receivedEvent} · `}
                    {statusLabels[v.new_status]}
                    {v.notes_changed ? ` · ${t.notesChanged}` : ""}
                  </p>
                  <p className="mt-1 break-all text-xs text-muted-foreground">
                    {date(v.created_at, language)}
                    {v.actor_id && <> · {t.administrator} <bdi dir="ltr">{v.actor_id}</bdi></>}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}
    </dialog>
  );
}
