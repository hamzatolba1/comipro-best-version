"use client";

import { AlertCircle, Loader2, PackageSearch, Search } from "lucide-react";
import Link from "next/link";
import type React from "react";
import { useState } from "react";

type PublicTrackedOrder = {
  order_reference: string;
  service_title: string;
  status: string;
  service_type: string;
  country: string | null;
  created_at: string;
  updated_at: string;
};

export default function TrackOrderPage() {
  const [reference, setReference] = useState("");
  const [email, setEmail] = useState("");
  const [order, setOrder] = useState<PublicTrackedOrder | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setOrder(null);
    setLoading(true);

    const response = await fetch("/api/track-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reference, email }),
    });
    const body = await response.json();
    setLoading(false);

    if (!response.ok) {
      setError(body.error ?? "Could not track this order.");
      return;
    }

    setOrder(body.order);
  };

  return (
    <main className="min-h-screen bg-background pt-24 pb-24">
      <section className="mx-auto max-w-3xl px-4 sm:px-6">
        <div className="rounded-[2rem] border border-border/60 bg-white p-8 text-center shadow-sm dark:bg-[#1D2027] sm:p-12">
          <PackageSearch className="mx-auto h-14 w-14 text-corporate-green" />
          <h1 className="mt-5 text-4xl font-black tracking-tight">Track your order</h1>
          <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
            Enter your order reference and email to see a privacy-safe status summary. Login for messages, files, payment details, and full timeline.
          </p>

          <form onSubmit={submit} className="mt-8 grid gap-3 text-left">
            <label className="space-y-2">
              <span className="text-sm font-bold">Order reference</span>
              <div className="relative">
                <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={reference}
                  onChange={(event) => setReference(event.target.value)}
                  placeholder="CMP-20260722-ABC123"
                  className="h-12 w-full rounded-2xl border border-border bg-background pl-11 pr-4 font-medium outline-none focus:ring-2 focus:ring-corporate-green"
                  required
                />
              </div>
            </label>

            <label className="space-y-2">
              <span className="text-sm font-bold">Email address</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@company.com"
                className="h-12 w-full rounded-2xl border border-border bg-background px-4 font-medium outline-none focus:ring-2 focus:ring-corporate-green"
                required
              />
            </label>

            <button type="submit" disabled={loading} className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-corporate-green px-6 font-black text-white disabled:opacity-60">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Check status
            </button>
          </form>

          {error ? (
            <div className="mt-5 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-left text-sm font-bold text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              {error}
            </div>
          ) : null}

          {order ? (
            <div className="mt-6 rounded-3xl border border-border/60 bg-background p-5 text-left">
              <p className="text-xs font-black uppercase tracking-[0.18em] text-corporate-green">{order.order_reference}</p>
              <h2 className="mt-2 text-2xl font-black">{order.service_title}</h2>
              <dl className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-muted/60 p-4">
                  <dt className="text-xs font-bold uppercase text-muted-foreground">Status</dt>
                  <dd className="mt-1 font-black">{order.status.replaceAll("_", " ")}</dd>
                </div>
                <div className="rounded-2xl bg-muted/60 p-4">
                  <dt className="text-xs font-bold uppercase text-muted-foreground">Type</dt>
                  <dd className="mt-1 font-black">{order.service_type}</dd>
                </div>
                <div className="rounded-2xl bg-muted/60 p-4">
                  <dt className="text-xs font-bold uppercase text-muted-foreground">Country</dt>
                  <dd className="mt-1 font-black">{order.country ?? "Global/remote"}</dd>
                </div>
                <div className="rounded-2xl bg-muted/60 p-4">
                  <dt className="text-xs font-bold uppercase text-muted-foreground">Updated</dt>
                  <dd className="mt-1 font-black">{new Date(order.updated_at ?? order.created_at).toLocaleDateString()}</dd>
                </div>
              </dl>
              <Link href="/dashboard/orders" className="mt-5 inline-flex rounded-full bg-corporate-green px-5 py-3 text-sm font-black text-white">
                Login for full details
              </Link>
            </div>
          ) : null}
        </div>
      </section>
    </main>
  );
}
