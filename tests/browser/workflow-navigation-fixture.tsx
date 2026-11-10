import React from "react";

// Only the isolated test bundle substitutes navigation/media. App routes and authorization are untouched.
export function useRouter() {
  return { push: (href: string) => window.dispatchEvent(new CustomEvent("fixture-navigation", { detail: href })), refresh: () => window.dispatchEvent(new Event("fixture-router-refresh")) };
}
export default function FixtureLink({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return <a {...props} href={href}>{children}</a>;
}
export function FixtureImage({ src, alt, className, ...props }: { src: string; alt: string; className?: string; fill?: boolean; sizes?: string }) {
  return React.createElement("img", { src, alt, className, sizes: props.sizes, style: props.fill ? { position: "absolute", inset: 0, height: "100%", width: "100%", objectFit: "cover" } : undefined });
}
