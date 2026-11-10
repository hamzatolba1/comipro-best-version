"use client";

import { createClient, isAuthConfigured } from "@/lib/supabase/client";
import { authFailure, authErrors } from "@/lib/auth/public-config";
import { useLanguage } from "@/i18n/language-context";
import { isSafeRelativePath } from "@/lib/validation/shared";
import { Apple, Chrome, Loader2 } from "lucide-react";
import React from "react";

type SocialAuthButtonsProps = {
  nextPath?: string;
  mode?: "login" | "signup";
};

type OAuthProvider = "google" | "apple";

export function SocialAuthButtons({
  nextPath = "/dashboard",
  mode = "login",
}: SocialAuthButtonsProps) {
  const supabase = React.useMemo(() => createClient(), []);
  const [loadingProvider, setLoadingProvider] =
    React.useState<OAuthProvider | null>(null);
  const [failure, setFailure] = React.useState("");
  const [enabledProviders, setEnabledProviders] = React.useState<OAuthProvider[]>([]);
  const { language } = useLanguage();
  const labels = {
    en: { login: "Sign in with", signup: "Continue with", or: "or" },
    fr: { login: "Se connecter avec", signup: "Continuer avec", or: "ou" },
    ar: { login: "تسجيل الدخول باستخدام", signup: "المتابعة باستخدام", or: "أو" },
  }[language];
  const actionLabel = labels[mode];

  React.useEffect(() => {
    const controller = new AbortController();
    fetch("/api/auth/providers", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) return;
        const data = await response.json();
        if (!controller.signal.aborted && Array.isArray(data.providers)) {
          setEnabledProviders(data.providers.filter(
            (provider: unknown): provider is OAuthProvider => provider === "google" || provider === "apple",
          ));
        }
      })
      .catch(() => { /* Email sign-in remains available if discovery fails. */ });
    return () => controller.abort();
  }, []);

  const signInWithProvider = async (provider: OAuthProvider) => {
    if (!isAuthConfigured()) {
      setFailure(authErrors[language].configuration);
      return;
    }
    setFailure("");
    setLoadingProvider(provider);
    try {
      const safeNextPath = isSafeRelativePath(nextPath, "/dashboard");
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNextPath)}`;

      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo,
          queryParams:
            provider === "google"
              ? { access_type: "offline", prompt: "consent" }
              : undefined,
        },
      });

      if (error) {
        setLoadingProvider(null);
        setFailure(authErrors[language][authFailure(error)]);
      }
    } catch (error) {
      setFailure(authErrors[language][authFailure(error)]);
      setLoadingProvider(null);
    }
  };

  const providers: {
    key: OAuthProvider;
    label: string;
    icon: React.ReactNode;
  }[] = [
    { key: "google", label: "Google", icon: <Chrome className="h-4 w-4" /> },
    { key: "apple", label: "Apple", icon: <Apple className="h-4 w-4" /> },
  ];

  if (enabledProviders.length === 0) return null;

  return (
    <div className="space-y-3">
      {failure && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-300">
          {failure}
        </p>
      )}
      <div className={`grid gap-3 ${enabledProviders.length > 1 ? "sm:grid-cols-2" : ""}`}>
        {providers.filter((provider) => enabledProviders.includes(provider.key)).map((provider) => {
          const loading = loadingProvider === provider.key;

          return (
            <button
              key={provider.key}
              type="button"
              onClick={() => signInWithProvider(provider.key)}
              disabled={Boolean(loadingProvider)}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 text-sm font-bold text-foreground shadow-sm transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                provider.icon
              )}
              {actionLabel} {provider.label}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-border/70" />
        <span className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">
          {labels.or}
        </span>
        <div className="h-px flex-1 bg-border/70" />
      </div>
    </div>
  );
}
