"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
  Loader2,
} from "lucide-react";
import { useLanguage } from "@/i18n/language-context";
import { operationsText, localizedOrderStatus } from "@/i18n/operations";
import { useAuth } from "@/components/auth-provider";
import { ConfirmedDeleteButton } from "./confirmed-delete-button";
import { AdminPasswordResetButton } from "./password-reset-manager";
type Customer = {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  company_name: string | null;
  address?: string;
  country: string | null;
  city: string | null;
  blocked: boolean;
  created_at: string;
};
type Order = {
  id: string;
  order_reference: string;
  service_title: string;
  status: string;
  created_at: string;
  updated_at: string;
};
type Results = {
  items?: Customer[];
  total?: number;
  customer?: Customer;
  orders?: Order[];
  orderTotal?: number;
  tickets?: {
    id: string;
    subject: string;
    status: string;
    created_at: string;
  }[];
  history?: {
    id: string;
    order_id: string;
    to_status: string | null;
    created_at: string;
  }[];
};
export function CustomerWorkspace({ id }: { id?: string }) {
  const router = useRouter();
  const { role } = useAuth();
  const { language } = useLanguage(),
    t = operationsText[language];
  const [page, setPage] = useState(1),
    [search, setSearch] = useState(""),
    [status, setStatus] = useState("all"),
    [sort, setSort] = useState("newest");
  const [data, setData] = useState<Results | null>(null),
    [busy, setBusy] = useState(true),
    [failed, setFailed] = useState(false),
    [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setBusy(true);
      setFailed(false);
      const query = new URLSearchParams({
        page: String(page),
        search,
        status,
        sort,
        ...(id ? { id } : {}),
      });
      void fetch(`/api/admin/customers?${query}`, {
        cache: "no-store",
        signal: controller.signal,
      })
        .then(async (response) => {
          if (!response.ok) throw new Error("load");
          const body = await response.json();
          if (!controller.signal.aborted) setData(body);
        })
        .catch(() => {
          if (!controller.signal.aborted) setFailed(true);
        })
        .finally(() => {
          if (!controller.signal.aborted) setBusy(false);
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [id, page, search, status, sort, revision]);
  const date = (value: string) => new Date(value).toLocaleString(language);
  const total = id ? (data?.orderTotal ?? 0) : (data?.total ?? 0);
  async function deleteAccount(customer: Customer, confirmation: string) {
    const response = await fetch("/api/admin/users", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: customer.id, confirmation }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || t.failed);
    if (id) router.push("/admin/customers");
    else setRevision((value) => value + 1);
  }
  const pagination = (
    <div className="flex items-center justify-end gap-4 py-4">
      <span className="text-sm text-muted-foreground">
        {total} · {page} / {Math.max(1, Math.ceil(total / 25))}
      </span>
      <button
        aria-label={t.previous}
        disabled={busy || page === 1}
        onClick={() => setPage(page - 1)}
        className="rounded-md border border-border p-3 disabled:opacity-40"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <button
        aria-label={t.next}
        disabled={busy || page * 25 >= total}
        onClick={() => setPage(page + 1)}
        className="rounded-md border border-border p-3 disabled:opacity-40"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
  return (
    <div className="space-y-6 text-foreground">
      <header className="flex items-center justify-between gap-4">
        <div>
          {id && (
            <Link
              href="/admin/customers"
              className="text-sm text-corporate-green"
            >
              {t.back}
            </Link>
          )}
          <h1 className="mt-2 text-2xl font-bold">
            {id ? data?.customer?.full_name || t.customer : t.customers}
          </h1>
        </div>
        <button
          aria-label={t.retry}
          onClick={() => setRevision(revision + 1)}
          className="rounded-md border border-border p-3"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
      </header>
      {id && data?.customer && role === "super_admin" && (
        <div className="flex flex-wrap gap-3">
          <Link
            href={`/admin/recruitment?tab=members&member=${encodeURIComponent(data.customer.id)}`}
            className="inline-flex min-h-11 items-center rounded-md border border-border px-4 text-sm text-corporate-green"
          >
            {t.recruitmentRecords}
          </Link>
          <AdminPasswordResetButton userId={data.customer.id} name={data.customer.full_name || data.customer.email || data.customer.id} email={data.customer.email} role="client" />
          <ConfirmedDeleteButton
            label={t.deleteAccount}
            title={t.deleteTitle}
            description={t.deleteWarning}
            confirmationLabel={t.confirmDelete}
            confirmationPhrase={data.customer.email || data.customer.id}
            cancelLabel={t.cancelAction}
            onDelete={(confirmation) => deleteAccount(data.customer!, confirmation)}
          />
        </div>
      )}
      {!id && (
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px_180px]">
          <label className="relative">
            <Search className="absolute start-3 top-3.5 h-4 w-4 text-muted-foreground" />
            <input
              aria-label={t.search}
              value={search}
              maxLength={100}
              placeholder={`${t.name}, ${t.email}, ${t.phone}`}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              className="h-11 w-full rounded-md border border-border bg-background pe-3 ps-10"
            />
          </label>
          <select
            aria-label={t.status}
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="h-11 min-w-0 rounded-md border border-border bg-background px-3"
          >
            <option value="all">{t.all}</option>
            <option value="active">{t.active}</option>
            <option value="blocked">{t.blocked}</option>
          </select>
          <select
            aria-label={t.registered}
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
              setPage(1);
            }}
            className="h-11 rounded-md border border-border bg-background px-3"
          >
            <option value="newest">{t.newest}</option>
            <option value="oldest">{t.oldest}</option>
            <option value="name">{t.name}</option>
          </select>
        </div>
      )}
      {failed && (
        <p
          role="alert"
          className="rounded-md border border-red-400/40 p-4 text-red-600 dark:text-red-300"
        >
          {t.failed}
        </p>
      )}
      {busy && (
        <div role="status" className="flex items-center gap-3 p-4">
          <Loader2 className="h-5 w-5 animate-spin" />
          {t.loading}
        </div>
      )}
      {!busy &&
        !failed &&
        data &&
        (id && data.customer ? (
          <>
            <section>
              <h2 className="mb-4 text-lg font-bold">{t.account}</h2>
              <dl className="grid gap-4 border-y border-border py-5 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  [t.email, data.customer.email],
                  [t.phone, data.customer.phone],
                  [t.company, data.customer.company_name],
                  [
                    t.address,
                    [
                      data.customer.address,
                      data.customer.city,
                      data.customer.country,
                    ]
                      .filter(Boolean)
                      .join(", "),
                  ],
                  [t.status, data.customer.blocked ? t.blocked : t.active],
                  [t.registered, date(data.customer.created_at)],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-sm text-muted-foreground">{label}</dt>
                    <dd className="mt-1 break-words [overflow-wrap:anywhere]">
                      {value || "-"}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
            <section>
              <h2 className="mb-4 text-lg font-bold">
                {t.orders} / {t.conversations}
              </h2>
              {data.orders?.length ? (
                data.orders.map((order) => (
                  <article
                    key={order.id}
                    className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-4"
                  >
                    <div>
                      <p className="font-semibold">{order.service_title}</p>
                      <p className="text-sm text-muted-foreground">
                        {order.order_reference} · {date(order.created_at)}
                      </p>
                    </div>
                    <span className="text-sm">
                      {localizedOrderStatus(order.status, language)}
                    </span>
                    <Link
                      href={`/admin/messages?order=${order.id}`}
                      className="inline-flex min-h-11 items-center text-sm text-corporate-green"
                    >
                      {t.conversations}
                    </Link>
                  </article>
                ))
              ) : (
                <p>{t.empty}</p>
              )}
              {pagination}
            </section>
            <section>
              <h2 className="mb-4 text-lg font-bold">{t.activity}</h2>
              {data.history?.length ? (
                <ol className="space-y-3 border-s border-border ps-4">
                  {data.history.map((event) => (
                    <li key={event.id}>
                      <p className="text-sm font-semibold">
                        {event.to_status
                          ? localizedOrderStatus(event.to_status, language)
                          : t.activity}
                      </p>
                      <time
                        dateTime={event.created_at}
                        className="text-xs text-muted-foreground"
                      >
                        {date(event.created_at)}
                      </time>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-muted-foreground">{t.empty}</p>
              )}
            </section>
            <section>
              <h2 className="mb-4 text-lg font-bold">
                {t.support} · {t.visible}
              </h2>
              {data.tickets?.map((ticket) => (
                <div key={ticket.id} className="border-b border-border py-3">
                  <Link
                    href="/admin/support"
                    className="font-semibold text-corporate-green"
                  >
                    {ticket.subject}
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    {ticket.status} · {date(ticket.created_at)}
                  </p>
                </div>
              ))}
              {!data.tickets?.length && <p>{t.empty}</p>}
            </section>
          </>
        ) : (
          <>
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className={`w-full ${role === "super_admin" ? "min-w-[1060px]" : "min-w-[680px]"} text-start text-sm`}>
                <thead className="bg-muted">
                  <tr>
                    {[t.name, t.email, t.phone, t.status, t.registered, ...(role === "super_admin" ? [t.actions] : [])].map(
                      (label) => (
                        <th
                          key={label}
                          scope="col"
                          className="p-4 text-start font-semibold"
                        >
                          {label}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {data.items?.map((customer) => (
                    <tr key={customer.id} className="border-t border-border">
                      <td className="p-4">
                        <Link
                          href={`/admin/customers/${customer.id}`}
                          className="font-semibold text-corporate-green"
                        >
                          {customer.full_name || customer.email || t.open}
                        </Link>
                      </td>
                      <td className="p-4">{customer.email || "-"}</td>
                      <td className="p-4" dir="ltr">
                        {customer.phone || "-"}
                      </td>
                      <td className="p-4">
                        {customer.blocked ? t.blocked : t.active}
                      </td>
                      <td className="p-4">{date(customer.created_at)}</td>
                      {role === "super_admin" && <td className="p-4">
                        <div className="flex flex-wrap gap-2">
                          <Link
                            href={`/admin/recruitment?tab=members&member=${encodeURIComponent(customer.id)}`}
                            className="inline-flex min-h-11 items-center rounded-md border border-border px-3 text-xs text-corporate-green"
                          >
                            {t.recruitmentRecords}
                          </Link>
                          <AdminPasswordResetButton
                            userId={customer.id}
                            name={customer.full_name || customer.email || customer.id}
                            email={customer.email}
                            role="client"
                          />
                          <ConfirmedDeleteButton
                            label={t.deleteAccount}
                            title={t.deleteTitle}
                            description={t.deleteWarning}
                            confirmationLabel={t.confirmDelete}
                            confirmationPhrase={customer.email || customer.id}
                            cancelLabel={t.cancelAction}
                            onDelete={(confirmation) => deleteAccount(customer, confirmation)}
                          />
                        </div>
                      </td>}
                    </tr>
                  ))}
                </tbody>
              </table>
              {!data.items?.length && <p className="p-5">{t.empty}</p>}
            </div>
            {pagination}
          </>
        ))}
    </div>
  );
}
