import { Card, CardBody } from "@/components/ui/card";

type AdminSimplePageProps = {
  eyebrow: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  children?: React.ReactNode;
};

export function AdminSimplePage({ eyebrow, title, description, icon, children }: AdminSimplePageProps) {
  return (
    <div className="space-y-6">
      <section className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-6 text-white shadow-2xl shadow-black/20 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.22em] text-emerald-300">{eyebrow}</p>
            <h1 className="mt-3 max-w-3xl text-3xl font-black tracking-tight sm:text-4xl">{title}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/60">{description}</p>
          </div>
          <div className="flex h-14 w-14 items-center justify-center rounded-3xl bg-corporate-green text-white shadow-lg shadow-corporate-green/30">
            {icon}
          </div>
        </div>
      </section>

      {children ?? (
        <Card className="border-white/10 bg-white/[0.04] text-white">
          <CardBody>
            <p className="text-sm leading-relaxed text-white/60">
              This module is connected to the enterprise admin architecture and ready for deeper workflow automation.
            </p>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
