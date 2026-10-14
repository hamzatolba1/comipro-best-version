import Link from "next/link";
import { cn } from "@/lib/utils";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
};

type ButtonLinkProps = React.AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  variant?: "primary" | "secondary" | "ghost" | "danger";
};

const variants = {
  primary: "bg-corporate-green text-white shadow-sm shadow-corporate-green/20 hover:bg-corporate-green-hover",
  secondary: "border border-border/70 bg-card text-foreground hover:bg-muted",
  ghost: "text-foreground/75 hover:bg-muted hover:text-foreground",
  danger: "bg-red-600 text-white hover:bg-red-700",
};

const baseClass =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-black transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-corporate-green disabled:pointer-events-none disabled:opacity-60";

export function Button({ className, variant = "primary", ...props }: ButtonProps) {
  return <button className={cn(baseClass, variants[variant], className)} {...props} />;
}

export function ButtonLink({ className, variant = "primary", href, ...props }: ButtonLinkProps) {
  return <Link href={href} className={cn(baseClass, variants[variant], className)} {...props} />;
}
