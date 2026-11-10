"use client";
import { AlertCircle, RefreshCw } from "lucide-react";
import { useLanguage } from "@/i18n/language-context";
import { operationsText } from "@/i18n/operations";
export function RequestError({ onRetry }: { onRetry: () => void }) {
  const { language } = useLanguage(),
    t = operationsText[language];
  return (
    <section role="alert" className="mx-auto max-w-xl space-y-4 py-12">
      <AlertCircle className="h-8 w-8 text-red-500" />
      <h1 className="text-xl font-semibold">{t.failed}</h1>
      <button
        onClick={onRetry}
        className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border px-4"
      >
        <RefreshCw className="h-4 w-4" />
        {t.retry}
      </button>
    </section>
  );
}
