"use client";
import React from "react";
import { Heart, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { useLanguage } from "@/i18n/language-context";
import { toast } from "sonner";
export function SaveServiceButton({
  slug,
  saved,
  onChange,
}: {
  slug: string;
  saved: boolean;
  onChange: (saved: boolean) => void;
}) {
  const { user } = useAuth();
  const { language } = useLanguage();
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const label =
    language === "ar"
      ? saved
        ? "إزالة من المحفوظات"
        : "حفظ الخدمة"
      : language === "fr"
        ? saved
          ? "Retirer des favoris"
          : "Enregistrer"
        : saved
          ? "Remove saved service"
          : "Save service";
  async function toggle() {
    if (!user) {
      router.push("/login?next=/services");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/saved-services", {
        method: saved ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw new Error((await response.json()).error);
      onChange(!saved);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save service.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <button
      type="button"
      disabled={busy}
      aria-pressed={saved}
      title={label}
      onClick={toggle}
      className="inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-semibold text-muted-foreground hover:bg-muted"
    >
      {busy ? (
        <LoaderCircle size={16} className="animate-spin" />
      ) : (
        <Heart size={16} fill={saved ? "currentColor" : "none"} />
      )}{" "}
      {label}
    </button>
  );
}
