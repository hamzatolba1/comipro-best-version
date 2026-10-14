"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SaveServiceButton } from "@/components/services/save-button";
import { useLanguage } from "@/i18n/language-context";
import { portalText } from "@/i18n/portal";
export function SavedServices({
  items,
}: {
  items: { slug: string; title: string; available: boolean; href: string }[];
}) {
  const router = useRouter();
  const { language } = useLanguage();
  const t = portalText[language];
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">{t.saved}</h1>
      {items.length ? (
        items.map((item) => (
          <article
            key={item.slug}
            className="flex flex-wrap justify-between gap-4 border-b border-border py-4"
          >
            {item.available ? (
              <Link className="font-semibold underline" href={item.href}>
                {item.title}
              </Link>
            ) : (
              <p className="text-muted-foreground">
                {item.title} · {t.unavailable}
              </p>
            )}
            <SaveServiceButton
              slug={item.slug}
              saved
              onChange={() => router.refresh()}
            />
          </article>
        ))
      ) : (
        <div className="space-y-5 py-8">
          <p className="text-muted-foreground">{t.emptySaved}</p>
          <Link className="text-corporate-green underline" href="/services">
            {t.browse}
          </Link>
        </div>
      )}
    </div>
  );
}
