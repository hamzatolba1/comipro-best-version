import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";

export function Footer() {
  return (
    <footer className="border-t border-border/60 bg-[#101318] text-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <BrandLogo onDark />
          </div>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-white/58">
            Digital, field, commerce, rental, and enterprise services managed through one secure ordering, tracking, messaging, and support experience.
          </p>
        </div>
        <div>
          <h2 className="text-sm font-black uppercase tracking-[0.18em] text-white/45">Platform</h2>
          <ul className="mt-4 space-y-3 text-sm font-semibold text-white/65">
            <li><Link href="/services" className="hover:text-corporate-green">Services</Link></li>
            <li><Link href="/recrutement" className="hover:text-corporate-green">Recrutement</Link></li>
            <li><Link href="/solutions" className="hover:text-corporate-green">Solutions</Link></li>
            <li><Link href="/countries" className="hover:text-corporate-green">Countries</Link></li>
            <li><Link href="/track-order" className="hover:text-corporate-green">Track order</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-black uppercase tracking-[0.18em] text-white/45">Company</h2>
          <ul className="mt-4 space-y-3 text-sm font-semibold text-white/65">
            <li><Link href="/about" className="hover:text-corporate-green">About</Link></li>
            <li><Link href="/contact" className="hover:text-corporate-green">Contact</Link></li>
            <li><Link href="/privacy" className="hover:text-corporate-green">Privacy</Link></li>
            <li><Link href="/terms" className="hover:text-corporate-green">Terms</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 px-4 py-5 text-center text-xs font-semibold text-white/45">
        Copyright {new Date().getFullYear()} Comipro. All rights reserved.
      </div>
    </footer>
  );
}
