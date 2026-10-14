"use client";

import { createClient } from "@/lib/supabase/client";
import { isSafeRelativePath } from "@/lib/validation/shared";
import { Apple, Chrome, Loader2 } from "lucide-react";
import React from "react";

type SocialAuthButtonsProps = {
  nextPath?: string;
  mode?: "login" | "signup";
};

type OAuthProvider = "google" | "apple";

export function SocialAuthButtons({ nextPath = "/dashboard", mode = "login" }: SocialAuthButtonsProps) {
  const supabase = React.useMemo(() => createClient(), []);
  const [loadingProvider, setLoadingProvider] = React.useState<OAuthProvider | null>(null);
  const actionLabel = mode === "signup" ? "Continue with" : "Sign in with";

  const signInWithProvider = async (provider: OAuthProvider) => {
    setLoadingProvider(provider);

    const safeNextPath = isSafeRelativePath(nextPath, "/dashboard");
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNextPath)}`;

    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo,
        queryParams: provider === "google" ? { access_type: "offline", prompt: "consent" } : undefined,
      },
    });

    if (error) {
      setLoadingProvider(null);
      window.alert(error.message);
    }
  };

  const providers: { key: OAuthProvider; label: string; icon: React.ReactNode }[] = [
    { key: "google", label: "Google", icon: <Chrome className="h-4 w-4" /> },
    { key: "apple", label: "Apple", icon: <Apple className="h-4 w-4" /> },
  ];

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {providers.map((provider) => {
          const loading = loadingProvider === provider.key;

          return (
            <button
              key={provider.key}
              type="button"
              onClick={() => signInWithProvider(provider.key)}
              disabled={Boolean(loadingProvider)}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 text-sm font-bold text-foreground shadow-sm transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : provider.icon}
              {actionLabel} {provider.label}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-border/70" />
        <span className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">or</span>
        <div className="h-px flex-1 bg-border/70" />
      </div>
    </div>
  );
}
