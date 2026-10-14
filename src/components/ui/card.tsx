import { cn } from "@/lib/utils";

type CardProps = React.HTMLAttributes<HTMLDivElement>;

export function Card({ className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        "rounded-[1.5rem] border border-border/60 bg-card text-card-foreground shadow-sm shadow-black/5",
        className
      )}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: CardProps) {
  return <div className={cn("border-b border-border/50 p-5 sm:p-6", className)} {...props} />;
}

export function CardBody({ className, ...props }: CardProps) {
  return <div className={cn("p-5 sm:p-6", className)} {...props} />;
}
