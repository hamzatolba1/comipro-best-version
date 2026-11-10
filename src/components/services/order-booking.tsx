"use client";

import { createClient } from "@/lib/supabase/client";
import {
  supportedCountries,
  type Country,
  type CatalogService,
} from "@/lib/services/catalog";
import {
  ArrowLeft,
  Banknote,
  Check,
  CreditCard,
  Loader2,
  Lock,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useLanguage } from "@/i18n/language-context";
import { dashboardPageText } from "@/i18n/dashboard-pages";
import { marketplaceText } from "@/i18n/marketplace";

export default function OrderBookingPage({
  service,
}: {
  service: CatalogService;
}) {
  const router = useRouter();
  const { language } = useLanguage();
  const t = dashboardPageText[language].serviceOrder;
  const market = marketplaceText[language];
  const supabase = useMemo(() => createClient(), []);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [country, setCountry] = useState<Country | "">("");
  const [city, setCity] = useState("");
  const [requirements, setRequirements] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "bank_transfer">(
    "cash",
  );
  const [paymentProofUrl, setPaymentProofUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const submission = useRef<{ payload: string; key: string } | null>(null);

  useEffect(() => {
    supabase.auth
      .getUser()
      .then(({ data }) => setIsAuthenticated(Boolean(data.user)));
  }, [supabase]);

  if (!service) {
    return (
      <main className="min-h-screen bg-background pt-32">
        <div className="mx-auto max-w-3xl px-6 text-center">
          <h1 className="text-3xl font-black">{t.notFound}</h1>
          <Link
            href="/services"
            className="mt-6 inline-flex rounded-full bg-corporate-green px-5 py-3 font-bold text-white"
          >
            {t.backToServices}
          </Link>
        </div>
      </main>
    );
  }

  const availableCountries = service.countries ?? supportedCountries;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving) return;

    if (!isAuthenticated) {
      router.push(`/login?next=/services/${service.slug}/order`);
      return;
    }

    if (service.type === "offline" && !country) {
      toast.error(t.needCountry);
      return;
    }

    if (!requirements.trim()) {
      toast.error(t.needBrief);
      return;
    }

    setSaving(true);
    try {
      const payload = JSON.stringify({
        service_slug: service.slug,
        country: country || null,
        city: city || null,
        requirements,
        payment_method: paymentMethod,
        payment_proof_url: paymentProofUrl || null,
      });
      if (submission.current?.payload !== payload) submission.current = { payload, key: crypto.randomUUID() };
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": submission.current.key },
        body: payload,
      });

      if (!response.ok) {
        toast.error(t.failed);
        return;
      }

      toast.success(t.created);
      router.push("/dashboard/orders");
      router.refresh();
    } catch {
      toast.error(t.connectionError);
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="min-h-screen bg-background pt-24 pb-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Link
          href={`/services/${service.slug}`}
          className="mb-8 inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          {t.backToService}
        </Link>

        <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="rounded-[2rem] border border-border/60 bg-white p-6 shadow-sm dark:bg-[#1D2027] sm:p-8">
              <div className="mb-8">
                <p className="text-sm font-bold uppercase tracking-wider text-corporate-green">
                  {t.title}
                </p>
                <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">
                  {service.title}
                </h1>
                <p className="mt-3 text-muted-foreground">
                  {t.intro}
                </p>
              </div>

              {isAuthenticated === false && (
                <div className="mb-6 rounded-3xl border border-yellow-300/50 bg-yellow-50 p-5 text-yellow-900 dark:bg-yellow-500/10 dark:text-yellow-200">
                  <div className="flex items-start gap-3">
                    <Lock className="mt-0.5 h-5 w-5 shrink-0" />
                    <div>
                      <p className="font-black">
                        {t.loginOnly}
                      </p>
                      <p className="mt-1 text-sm opacity-80">
                        {t.publicBrowse}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-3">
                        <Link
                          href={`/login?next=/services/${service.slug}/order`}
                          className="rounded-full bg-corporate-green px-4 py-2 text-sm font-bold text-white"
                        >
                          {t.login}
                        </Link>
                        <Link
                          href="/signup"
                          className="rounded-full bg-white px-4 py-2 text-sm font-bold text-yellow-950 shadow-sm"
                        >
                          {t.createAccount}
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-bold">
                    {t.country}{" "}
                    {service.type === "offline" && (
                      <span className="text-red-500">*</span>
                    )}
                  </label>
                  <select
                    value={country}
                    onChange={(event) =>
                      setCountry(event.target.value as Country)
                    }
                    className="h-12 w-full rounded-2xl border border-border bg-background px-4 font-medium outline-none focus:ring-2 focus:ring-corporate-green"
                  >
                    <option value="">{t.selectCountry}</option>
                    {availableCountries.map((item) => (
                      <option key={item} value={item}>
                        {market.countryNames[item]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold">{t.city}</label>
                  <input
                    value={city}
                    onChange={(event) => setCity(event.target.value)}
                    placeholder={t.locationPlaceholder}
                    className="h-12 w-full rounded-2xl border border-border bg-background px-4 font-medium outline-none focus:ring-2 focus:ring-corporate-green"
                  />
                </div>
              </div>

              <div className="mt-5 space-y-2">
                <label className="text-sm font-bold">
                  {t.brief} <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={requirements}
                  onChange={(event) => setRequirements(event.target.value)}
                  rows={6}
                  placeholder={t.briefPlaceholder}
                  className="w-full rounded-2xl border border-border bg-background px-4 py-3 font-medium outline-none focus:ring-2 focus:ring-corporate-green"
                />
              </div>
            </div>

            <div className="rounded-[2rem] border border-border/60 bg-white p-6 shadow-sm dark:bg-[#1D2027] sm:p-8">
              <p className="text-sm font-bold uppercase tracking-wider text-corporate-green">
                {t.paymentMethod}
              </p>
              <h2 className="mt-2 text-2xl font-black">
                {t.choosePayment}
              </h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {[
                  {
                    key: "cash",
                    label: t.cash,
                    description: t.cashDescription,
                    icon: <Banknote className="h-5 w-5" />,
                  },
                  {
                    key: "bank_transfer",
                    label: t.transfer,
                    description: t.transferDescription,
                    icon: <CreditCard className="h-5 w-5" />,
                  },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() =>
                      setPaymentMethod(item.key as "cash" | "bank_transfer")
                    }
                    className={`rounded-3xl border p-5 text-start transition ${
                      paymentMethod === item.key
                        ? "border-corporate-green bg-corporate-green/10"
                        : "border-border hover:bg-muted"
                    }`}
                  >
                    <div className="flex items-center gap-3 font-black">
                      <span className="rounded-2xl bg-background p-2 text-corporate-green">
                        {item.icon}
                      </span>
                      {item.label}
                    </div>
                    <p className="mt-3 text-sm text-muted-foreground">
                      {item.description}
                    </p>
                  </button>
                ))}
              </div>

              {paymentMethod === "bank_transfer" && (
                <div className="mt-5 rounded-3xl border border-border bg-muted/50 p-5">
                  <p className="font-black">{t.transferInstructions}</p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {t.transferInfo}
                  </p>
                  <div className="mt-4 flex items-center gap-3 rounded-2xl border border-dashed border-border bg-background p-4">
                    <Upload className="h-5 w-5 text-corporate-green" />
                    <input
                      value={paymentProofUrl}
                      onChange={(event) =>
                        setPaymentProofUrl(event.target.value)
                      }
                      placeholder={t.paymentProof}
                      className="min-w-0 flex-1 bg-transparent text-sm font-medium outline-none"
                    />
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={saving || isAuthenticated === null}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-corporate-green px-6 py-4 text-base font-black text-white shadow-lg transition hover:bg-corporate-green-hover disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Check className="h-5 w-5" />
              )}
              {saving
                ? t.saving
                : isAuthenticated
                  ? t.createOrder
                  : t.loginContinue}
            </button>
          </form>

          <aside className="h-fit rounded-[2rem] border border-border/60 bg-white p-6 shadow-xl dark:bg-[#1D2027] lg:sticky lg:top-24">
            <img
              src={service.image}
              alt={service.title}
              className="h-44 w-full rounded-3xl object-cover"
            />
            <p className="mt-5 text-xs font-bold uppercase tracking-wider text-corporate-green">
              {market.categories[service.category] ?? service.category}
            </p>
            <h2 className="mt-2 text-2xl font-black">{service.title}</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {service.description}
            </p>
            <div className="mt-6 space-y-3 border-y border-border/60 py-5">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">{t.pricing}</span>
                <span className="font-black">{service.priceFrom}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">{t.delivery}</span>
                <span className="font-black">{service.delivery}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">{t.status}</span>
                <span className="font-black">{t.pendingReview}</span>
              </div>
            </div>
            <div className="mt-5 rounded-2xl bg-corporate-green/10 p-4 text-sm text-corporate-green">
              {t.timeline}
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
