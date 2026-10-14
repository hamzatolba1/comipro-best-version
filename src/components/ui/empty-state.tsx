import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type EmptyStateProps = {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  className?: string;
};

export function EmptyState({ icon, title, description, actionLabel, actionHref, className }: EmptyStateProps) {
  return (
    <div className={cn("rounded-[1.5rem] border border-dashed border-border/70 bg-muted/30 p-10 text-center", className)}>
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-card text-muted-foreground shadow-sm">
        {icon}
      </div>
      <h3 className="mt-5 text-xl font-black tracking-tight">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">{description}</p>
      {actionLabel && actionHref ? (
        <ButtonLink href={actionHref} className="mt-6">
          {actionLabel}
        </ButtonLink>
      ) : null}
    </div>
  );
}
