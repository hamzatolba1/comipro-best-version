import { AdminSimplePage } from "@/components/admin/admin-simple-page";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { Mail } from "lucide-react";

export default async function AdminEmailLogsPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("email_logs")
    .select("id, recipient, subject, template, status, created_at")
    .order("created_at", { ascending: false })
    .limit(80);

  return (
    <AdminSimplePage eyebrow="Email Logs" title="Track transactional email delivery." description="The schema supports premium branded email templates, SMTP status, retries, errors, and metadata." icon={<Mail className="h-7 w-7" />}>
      <Card className="border-white/10 bg-white/[0.04] text-white">
        <CardBody className="space-y-3">
          {data?.length ? data.map((email) => (
            <div key={email.id} className="rounded-2xl border border-white/10 bg-black/20 p-4">
              <Badge className="border-white/10 bg-white/10 text-white/70">{email.status}</Badge>
              <h2 className="mt-3 font-black">{email.subject}</h2>
              <p className="mt-1 text-sm text-white/55">{email.recipient} / {email.template}</p>
            </div>
          )) : <p className="text-sm text-white/60">No email logs yet. Connect SMTP/Resend to begin sending production emails.</p>}
        </CardBody>
      </Card>
    </AdminSimplePage>
  );
}
