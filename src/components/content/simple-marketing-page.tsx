import Link from "next/link";

type SimpleMarketingPageProps = {
  eyebrow: string;
  title: string;
  description: string;
  items: { title: string; body: string }[];
};

export function SimpleMarketingPage({ eyebrow, title, description, items }: SimpleMarketingPageProps) {
  return (
    <main className="min-h-screen bg-background pt-24 pb-24">
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="rounded-[2rem] border border-border/60 bg-[#101318] p-8 text-white shadow-2xl sm:p-12">
          <p className="text-sm font-bold uppercase tracking-wider text-emerald-300">{eyebrow}</p>
          <h1 className="mt-3 max-w-4xl text-4xl font-black tracking-tight sm:text-6xl">{title}</h1>
          <p className="mt-5 max-w-2xl text-white/65">{description}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/services" className="rounded-full bg-corporate-green px-6 py-3 text-center text-sm font-black text-white">Explore services</Link>
            <Link href="/contact" className="rounded-full border border-white/15 px-6 py-3 text-center text-sm font-black text-white/85">Request custom support</Link>
          </div>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {items.map((item) => (
            <article key={item.title} className="rounded-3xl border border-border/60 bg-white p-6 shadow-sm dark:bg-[#1D2027]">
              <h2 className="text-xl font-black">{item.title}</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{item.body}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
