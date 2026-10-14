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
  categoryLabels,
  statusLabels,
  type Application,
} from "@/lib/recruitment/applications";
import { recruitmentRequest } from "./shared";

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
const date = (v: string) =>
  new Intl.DateTimeFormat("fr", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Casablanca",
  }).format(new Date(v));
const errorText = (v: string) =>
  v === "setup"
    ? "La base de candidatures n’est pas encore configurée. Vérifiez la migration et les paramètres serveur."
    : v === "credentials"
      ? "Votre compte ne dispose pas de l’accès administrateur."
      : v === "conflict"
        ? "Cette candidature a été modifiée. Fermez puis rouvrez sa fiche avant de réessayer."
        : "L’opération a échoué. Réessayez sans fermer votre fiche.";

export function CandidateWorkspace() {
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
        }
      })
      .catch((e) => {
        if (active) setError(e.message);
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
    <div lang="fr" className="recruitment recruitment-admin space-y-7">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-emerald-300">Recrutement / Candidatures</p>
          <h1 className="mt-2 text-3xl font-bold">Candidatures COMIPRO</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Demandes publiques, distinctes des adhésions et du parrainage.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/recrutement" target="_blank" className="r-secondary">
            <ExternalLink size={16} />
            Formulaire public
          </Link>
          <button
            onClick={reload}
            className="r-icon"
            title="Actualiser"
            aria-label="Actualiser"
          >
            <RefreshCw size={18} />
          </button>
        </div>
      </header>
      {results && (
        <dl className="grid grid-cols-2 gap-5 border-y border-border py-6 sm:grid-cols-4 lg:grid-cols-7">
          {[
            [
              "Total",
              Object.values(results.summary).reduce((a, b) => a + b, 0),
            ],
            ...applicationStatuses.map((v) => [
              statusLabels[v],
              results.summary[v],
            ]),
            ["7 derniers jours", results.recent],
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
          Nom, téléphone ou e-mail
          <input name="search" className="r-input" maxLength={100} />
        </label>
        <label className="grid gap-2 text-sm">
          Statut
          <select className="r-input" name="status">
            <option value="">Tous les statuts</option>
            {applicationStatuses.map((v) => (
              <option key={v} value={v}>
                {statusLabels[v]}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-2 text-sm">
          Domaine
          <select className="r-input" name="category">
            <option value="">Tous les domaines</option>
            {applicationCategories.map((v) => (
              <option key={v} value={v}>
                {categoryLabels[v]}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-2 text-sm">
          Tri
          <select className="r-input" name="sort">
            <option value="newest">Plus récentes</option>
            <option value="oldest">Plus anciennes</option>
            <option value="name">Nom A–Z</option>
          </select>
        </label>
        <label className="grid gap-2 text-sm">
          À partir du (UTC)
          <input className="r-input" name="since" type="date" />
        </label>
        <label className="grid gap-2 text-sm">
          Jusqu’au (UTC, inclus)
          <input className="r-input" name="until" type="date" />
        </label>
        <button className="r-button self-end justify-center" type="submit">
          <Search size={18} />
          Rechercher
        </button>
      </form>
      {error && (
        <p
          role="alert"
          className="rounded-md border border-red-400/30 p-4 text-sm"
        >
          {errorText(error)}
        </p>
      )}
      {busy ? (
        <div
          role="status"
          className="flex min-h-40 items-center justify-center gap-3"
        >
          <LoaderCircle size={20} className="animate-spin" />
          Chargement des candidatures…
        </div>
      ) : (
        !error &&
        results && (
          <>
            {results.items.length === 0 ? (
              <p className="border-y border-border py-12 text-center text-muted-foreground">
                Aucune candidature ne correspond à votre recherche.
              </p>
            ) : (
              <div className="max-w-full overflow-x-auto">
                <table className="w-full min-w-[860px] text-start text-sm">
                  <caption className="sr-only">Candidatures reçues</caption>
                  <thead className="border-y border-border text-muted-foreground">
                    <tr>
                      {[
                        "Candidat",
                        "Coordonnées",
                        "Ville",
                        "Domaine",
                        "Date",
                        "Statut",
                        "Actions",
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
                            {item.phone}
                          </a>
                          {item.email && (
                            <a
                              className="mt-1 block text-muted-foreground underline"
                              href={`mailto:${item.email}`}
                            >
                              {item.email}
                            </a>
                          )}
                        </td>
                        <td className="p-3">{item.city}</td>
                        <td className="p-3">{categoryLabels[item.category]}</td>
                        <td className="p-3 whitespace-nowrap">
                          {date(item.created_at)}
                        </td>
                        <td className="p-3">{statusLabels[item.status]}</td>
                        <td className="p-3">
                          <button
                            className="r-secondary"
                            onClick={() => setSelected(item.id)}
                          >
                            Ouvrir
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <p>
                {results.total} résultat(s) · Page {page} /{" "}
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
                  Précédent
                </button>
                <button
                  className="r-secondary"
                  disabled={page * 25 >= results.total}
                  onClick={() => {
                    setBusy(true);
                    setPage((v) => v + 1);
                  }}
                >
                  Suivant
                </button>
              </div>
            </div>
          </>
        )
      )}
      {selected && (
        <CandidateDetail
          id={selected}
          close={() => setSelected("")}
          saved={reload}
        />
      )}
    </div>
  );
}

function CandidateDetail({
  id,
  close,
  saved,
}: {
  id: string;
  close: () => void;
  saved: () => void;
}) {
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
    if (!item || busy) return;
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
      setNotice("Modification enregistrée.");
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
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto rounded-md border border-border bg-card p-5 text-foreground backdrop:bg-black/70 sm:p-8"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-xl font-bold">Détail de candidature</h2>
        <button
          className="r-icon"
          title="Fermer"
          aria-label="Fermer"
          onClick={close}
        >
          <X size={18} />
        </button>
      </div>
      {error && (
        <p role="alert" className="my-5 text-sm text-red-300">
          {errorText(error)}
        </p>
      )}
      {notice && (
        <p role="status" className="my-5 text-sm text-emerald-300">
          {notice}
        </p>
      )}
      {!item && !error && (
        <p role="status" className="py-12">
          Chargement…
        </p>
      )}
      {item && (
        <div className="mt-6 space-y-7">
          <section>
            <h3 className="font-semibold">Candidat & coordonnées</h3>
            <p className="mt-3 text-lg font-bold break-words">
              {item.full_name}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {item.city} · {categoryLabels[item.category]}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a href={`tel:${item.phone}`} className="r-secondary">
                <Phone size={16} />
                {item.phone}
              </a>
              {item.email && (
                <a
                  href={`mailto:${item.email}`}
                  className="r-secondary max-w-full break-all"
                >
                  <Mail size={16} />
                  {item.email}
                </a>
              )}
            </div>
          </section>
          <section className="border-t border-border pt-5">
            <h3 className="font-semibold">Expérience professionnelle</h3>
            <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed">
              {item.experience || "Non renseignée"}
            </p>
            <h3 className="mt-5 font-semibold">Motivation</h3>
            <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed">
              {item.motivation || "Non renseignée"}
            </p>
            <p className="mt-5 break-all text-xs text-muted-foreground">
              Référence : {item.id} · Reçue le {date(item.created_at)}
            </p>
          </section>
          <form
            onSubmit={save}
            className="grid gap-4 border-t border-border pt-5"
          >
            <h3 className="font-semibold">Suivi administratif</h3>
            <label className="grid gap-2 text-sm">
              Statut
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
              Notes internes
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
              Enregistrer
            </button>
          </form>
          <section className="border-t border-border pt-5">
            <h3 className="font-semibold">Historique récent</h3>
            <ol className="mt-4 space-y-4">
              {history.map((v) => (
                <li
                  key={v.id}
                  className="border-s-2 border-corporate-green ps-4 text-sm"
                >
                  <p>
                    {v.old_status
                      ? `${statusLabels[v.old_status]} → `
                      : "Candidature reçue · "}
                    {statusLabels[v.new_status]}
                    {v.notes_changed ? " · Notes modifiées" : ""}
                  </p>
                  <p className="mt-1 break-all text-xs text-muted-foreground">
                    {date(v.created_at)}
                    {v.actor_id ? ` · Administrateur ${v.actor_id}` : ""}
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
