import Link from "next/link";
import type { ReactNode } from "react";

export function SimpleDashboardPage({
  eyebrow,
  title,
  description,
  icon,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  icon: ReactNode;
  actions: { label: string; href: string; primary?: boolean }[];
}) {
  return (
    <div className="max-w-5xl">
      <div className="rounded-[2rem] border border-border/60 bg-white p-8 shadow-sm dark:bg-[#1D2027]">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-corporate-green/10 text-corporate-green">
          {icon}
        </div>
        <p className="mt-6 text-sm font-bold uppercase tracking-wider text-corporate-green">
          {eyebrow}
        </p>
        <h1 className="mt-2 text-3xl font-black tracking-tight">{title}</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">{description}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          {actions.map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className={`rounded-full px-5 py-3 text-sm font-black ${
                action.primary
                  ? "bg-corporate-green text-white"
                  : "border border-border bg-background text-foreground"
              }`}
            >
              {action.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
