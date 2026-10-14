type LegalPageProps = {
  title: string;
  description: string;
  sections: { title: string; body: string }[];
};

export function LegalPage({ title, description, sections }: LegalPageProps) {
  return (
    <main className="min-h-screen bg-background pt-24 pb-24">
      <article className="mx-auto max-w-4xl px-4 sm:px-6">
        <header className="rounded-[2rem] border border-border/60 bg-[#101318] p-8 text-white shadow-2xl sm:p-12">
          <p className="text-sm font-bold uppercase tracking-wider text-emerald-300">Legal review required</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">{title}</h1>
          <p className="mt-5 max-w-2xl text-white/65">{description}</p>
        </header>

        <div className="mt-8 space-y-5">
          {sections.map((section) => (
            <section key={section.title} className="rounded-3xl border border-border/60 bg-white p-6 shadow-sm dark:bg-[#1D2027]">
              <h2 className="text-xl font-black">{section.title}</h2>
              <p className="mt-3 leading-relaxed text-muted-foreground">{section.body}</p>
            </section>
          ))}
        </div>
      </article>
    </main>
  );
}

export const legalReviewNotice =
  "This page is a product-ready content template for Comipro. A qualified legal professional should review it before the official comipro.ma launch.";
