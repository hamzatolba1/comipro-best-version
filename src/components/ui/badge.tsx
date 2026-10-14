import { cn } from "@/lib/utils";

type BadgeProps = {
  children: React.ReactNode;
  className?: string;
};

export function Badge({ children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1 rounded-full border border-border/60 bg-muted/70 px-3 py-1 text-xs font-black uppercase tracking-[0.08em] text-muted-foreground",
        className
      )}
    >
      {children}
    </span>
  );
}
