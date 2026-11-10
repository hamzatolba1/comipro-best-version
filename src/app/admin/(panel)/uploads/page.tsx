import { AdminSimplePage } from "@/components/admin/admin-simple-page";
import { Card, CardBody } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { FileArchive } from "lucide-react";
import { assertQuerySucceeded } from "@/lib/server/query";
import { cookies } from "next/headers";
import { LANGUAGE_COOKIE, languageFromCookie, formatLocaleNumber } from "@/i18n/locale";
import { adminPageText } from "@/i18n/admin-pages";

export default async function AdminUploadsPage() {
  const cookieStore = await cookies();
  const language = languageFromCookie(cookieStore.get(LANGUAGE_COOKIE)?.value);
  const t = adminPageText[language];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("uploads")
    .select("id, file_name, file_type, file_size, url, created_at")
    .order("created_at", { ascending: false })
    .limit(80);
  assertQuerySucceeded(error, "admin.uploads");

  return (
    <AdminSimplePage eyebrow="Uploads" title="Manage client files and payment proof." description="Upload records are permissioned and organized by user, order, and support ticket." icon={<FileArchive className="h-7 w-7" />}>
      <Card className="border-white/10 bg-white/[0.04] text-white">
        <CardBody className="space-y-3">
          {data?.length ? data.map((file) => (
            <a key={file.id} href={file.url} target="_blank" rel="noreferrer" className="block rounded-2xl border border-white/10 bg-black/20 p-4 transition hover:bg-white/10">
              <h2 className="font-black">{file.file_name}</h2>
              <p className="mt-1 text-sm text-white/55">{file.file_type ?? "file"} / {formatLocaleNumber(language, Number(file.file_size ?? 0))} {t.bytes}</p>
            </a>
          )) : <p className="text-sm text-white/60">{t.uploadsEmpty}</p>}
        </CardBody>
      </Card>
    </AdminSimplePage>
  );
}
