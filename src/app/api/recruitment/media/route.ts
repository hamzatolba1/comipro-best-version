import {
  recruitmentSession,
  guardRecruitment,
  apiError,
} from "@/lib/recruitment/server";
import { isPlatformAdmin } from "@/lib/auth/roles";
export async function POST(request: Request) {
  const guard = await guardRecruitment(request, "media", 5);
  if (guard) return guard;
  const session = await recruitmentSession(true);
  if (!isPlatformAdmin(session.profile?.role)) return Response.json({ error: "credentials" }, { status: session.user ? 403 : 401 });
  if (session.error) return apiError(session.error, session.status);
  try {
    if (Number(request.headers.get("content-length") ?? 0) > 5_300_000)
      return apiError("invalid", 413);
    const form = await request.formData();
    const file = form.get("file");
    if (
      !(file instanceof File) ||
      file.size === 0 ||
      file.size > 5_242_880 ||
      !["image/png", "image/jpeg", "image/webp"].includes(file.type)
    )
      return apiError("invalid");
    const buffer = new Uint8Array(await file.arrayBuffer());
    const png =
      buffer[0] === 137 &&
      buffer[1] === 80 &&
      buffer[2] === 78 &&
      buffer[3] === 71;
    const jpg = buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255;
    const webp =
      new TextDecoder().decode(buffer.slice(0, 4)) === "RIFF" &&
      new TextDecoder().decode(buffer.slice(8, 12)) === "WEBP";
    if (!(
      (file.type === "image/png" && png) ||
      (file.type === "image/jpeg" && jpg) ||
      (file.type === "image/webp" && webp)
    ))
      return apiError("invalid");
    const extension =
      file.type === "image/png"
        ? "png"
        : file.type === "image/jpeg"
          ? "jpg"
          : "webp";
    const path = `${session.user!.id}/${crypto.randomUUID()}.${extension}`;
    const { error } = await session.supabase.storage
      .from("recruitment-media")
      .upload(path, buffer, { contentType: file.type, upsert: false });
    if (error) return apiError("failed", 503);
    const { data } = session.supabase.storage
      .from("recruitment-media")
      .getPublicUrl(path);
    return Response.json({ url: data.publicUrl });
  } catch {
    return apiError("invalid");
  }
}
