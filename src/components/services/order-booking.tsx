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
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export default function OrderBookingPage({
  service,
}: {
  service: CatalogService;
}) {
  const router = useRouter();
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

  useEffect(() => {
    supabase.auth
      .getUser()
      .then(({ data }) => setIsAuthenticated(Boolean(data.user)));
  }, [supabase]);

  if (!service) {
    return (
      <main className="min-h-screen bg-background pt-32">
        <div className="mx-auto max-w-3xl px-6 text-center">
          <h1 className="text-3xl font-black">Service not found</h1>
          <Link
            href="/services"
            className="mt-6 inline-flex rounded-full bg-corporate-green px-5 py-3 font-bold text-white"
          >
            Back to services
          </Link>
        </div>
      </main>
    );
  }

  const availableCountries = service.countries ?? supportedCountries;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!isAuthenticated) {
      router.push(`/login?next=/services/${service.slug}/order`);
      return;
    }

    if (service.type === "offline" && !country) {
      toast.error("Please select the country for this offline service.");
      return;
    }

    if (!requirements.trim()) {
      toast.error("Please describe what you need.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_slug: service.slug,
          service_title: service.title,
          service_type: service.type,
          country: country || null,
          city: city || null,
          requirements,
          payment_method: paymentMethod,
          payment_proof_url: paymentProofUrl || null,
        }),
      });

      const body = await response.json();

      if (!response.ok) {
        toast.error(body.error || "Could not create order.");
        return;
      }

      toast.success("Order created. You can track it from your dashboard.");
      router.push("/dashboard/orders");
      router.refresh();
    } catch {
      toast.error("Connection failed. Please try again.");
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
          Back to service
        </Link>

        <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="rounded-[2rem] border border-border/60 bg-white p-6 shadow-sm dark:bg-[#1D2027] sm:p-8">
              <div className="mb-8">
                <p className="text-sm font-bold uppercase tracking-wider text-corporate-green">
                  Order request
                </p>
                <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">
                  {service.title}
                </h1>
                <p className="mt-3 text-muted-foreground">
                  Tell us what you need. The Comipro team will review the scope,
                  payment status, and timeline.
                </p>
              </div>

              {isAuthenticated === false && (
                <div className="mb-6 rounded-3xl border border-yellow-300/50 bg-yellow-50 p-5 text-yellow-900 dark:bg-yellow-500/10 dark:text-yellow-200">
                  <div className="flex items-start gap-3">
                    <Lock className="mt-0.5 h-5 w-5 shrink-0" />
                    <div>
                      <p className="font-black">
                        Login is required only to place the order.
                      </p>
                      <p className="mt-1 text-sm opacity-80">
                        You can keep browsing services publicly. To submit this
                        request, sign in or create an account.
                      </p>
                      <div className="mt-4 flex flex-wrap gap-3">
                        <Link
                          href={`/login?next=/services/${service.slug}/order`}
                          className="rounded-full bg-corporate-green px-4 py-2 text-sm font-bold text-white"
                        >
                          Login
                        </Link>
                        <Link
                          href="/signup"
                          className="rounded-full bg-white px-4 py-2 text-sm font-bold text-yellow-950 shadow-sm"
                        >
                          Create account
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-bold">
                    Country{" "}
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
                    <option value="">Select country</option>
                    {availableCountries.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold">City / location</label>
                  <input
                    value={city}
                    onChange={(event) => setCity(event.target.value)}
                    placeholder="Casablanca, Paris..."
                    className="h-12 w-full rounded-2xl border border-border bg-background px-4 font-medium outline-none focus:ring-2 focus:ring-corporate-green"
                  />
                </div>
              </div>

              <div className="mt-5 space-y-2">
                <label className="text-sm font-bold">
                  Project brief <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={requirements}
                  onChange={(event) => setRequirements(event.target.value)}
                  rows={6}
                  placeholder="Describe your goals, target audience, current situation, deadlines, and anything the team should know..."
                  className="w-full rounded-2xl border border-border bg-background px-4 py-3 font-medium outline-none focus:ring-2 focus:ring-corporate-green"
                />
              </div>
            </div>

            <div className="rounded-[2rem] border border-border/60 bg-white p-6 shadow-sm dark:bg-[#1D2027] sm:p-8">
              <p className="text-sm font-bold uppercase tracking-wider text-corporate-green">
                Payment method
              </p>
              <h2 className="mt-2 text-2xl font-black">
                Choose how you want to pay
              </h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {[
                  {
                    key: "cash",
                    label: "Cash payment",
                    description: "Pay in cash after team confirmation.",
                    icon: <Banknote className="h-5 w-5" />,
                  },
                  {
                    key: "bank_transfer",
                    label: "Bank Transfer",
                    description: "Transfer to Comipro, then upload proof.",
                    icon: <CreditCard className="h-5 w-5" />,
                  },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() =>
                      setPaymentMethod(item.key as "cash" | "bank_transfer")
                    }
                    className={`rounded-3xl border p-5 text-left transition ${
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
                  <p className="font-black">Bank transfer instructions</p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Use your order ID as transfer reference after the order is
                    created. If you already have proof, paste an image/document
                    URL below.
                  </p>
                  <div className="mt-4 flex items-center gap-3 rounded-2xl border border-dashed border-border bg-background p-4">
                    <Upload className="h-5 w-5 text-corporate-green" />
                    <input
                      value={paymentProofUrl}
                      onChange={(event) =>
                        setPaymentProofUrl(event.target.value)
                      }
                      placeholder="Payment proof URL (optional)"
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
              {isAuthenticated ? "Create order" : "Login to continue"}
            </button>
          </form>

          <aside className="h-fit rounded-[2rem] border border-border/60 bg-white p-6 shadow-xl dark:bg-[#1D2027] lg:sticky lg:top-24">
            <img
              src={service.image}
              alt={service.title}
              className="h-44 w-full rounded-3xl object-cover"
            />
            <p className="mt-5 text-xs font-bold uppercase tracking-wider text-corporate-green">
              {service.category}
            </p>
            <h2 className="mt-2 text-2xl font-black">{service.title}</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {service.description}
            </p>
            <div className="mt-6 space-y-3 border-y border-border/60 py-5">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Pricing</span>
                <span className="font-black">{service.priceFrom}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Delivery</span>
                <span className="font-black">{service.delivery}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Status</span>
                <span className="font-black">Pending review</span>
              </div>
            </div>
            <div className="mt-5 rounded-2xl bg-corporate-green/10 p-4 text-sm text-corporate-green">
              Your order timeline will appear in the dashboard after submission.
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
