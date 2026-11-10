import { AdminSimplePage } from "@/components/admin/admin-simple-page";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { Mail } from "lucide-react";
import { assertQuerySucceeded } from "@/lib/server/query";
import { cookies } from "next/headers";
import { LANGUAGE_COOKIE, languageFromCookie } from "@/i18n/locale";
import { adminPageText } from "@/i18n/admin-pages";

export default async function AdminEmailLogsPage() {
  const cookieStore = await cookies();
  const language = languageFromCookie(cookieStore.get(LANGUAGE_COOKIE)?.value);
  const t = adminPageText[language];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("email_logs")
    .select("id, recipient, subject, template, status, created_at")
    .order("created_at", { ascending: false })
    .limit(80);
  assertQuerySucceeded(error, "admin.email-logs");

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
          )) : <p className="text-sm text-white/60">{t.emailLogsEmpty}</p>}
        </CardBody>
      </Card>
    </AdminSimplePage>
  );
}
