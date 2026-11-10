import { fileTypeFromBuffer } from "file-type";
import { z } from "zod";
import { isPlatformAdmin } from "@/lib/auth/roles";
import {
  apiError,
  guardRecruitment,
  readJson,
  recruitmentSession,
} from "@/lib/recruitment/server";
import {
  memberPromotionCreateSchema,
  memberPromotionUpdateSchema,
  promotionVideoEmbedUrl,
} from "@/lib/recruitment/domain";
import { createPrivilegedClient } from "@/lib/supabase/admin";
import { portalRequestError } from "@/lib/opportunities/server";

const bucket = "recruitment-member-media";
const maximumItems = 12;
const maximumBytes = 25 * 1024 * 1024;
const adminQuerySchema = z.object({
  admin: z.literal("true"),
  page: z.coerce.number().int().min(1).max(10000).default(1),
});
const moderationSchema = z.object({
  id: z.uuid(),
  moderated_off: z.boolean(),
}).strict();
const deleteSchema = z.object({ id: z.uuid() }).strict();
const uploadMimeExtensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "video/mp4": "mp4",
  "video/webm": "webm",
};

async function adminSession() {
  const session = await recruitmentSession(true);
  if (session.error) return { session, response: apiError(session.error, session.status) };
  if (!isPlatformAdmin(session.profile?.role))
    return { session, response: apiError("credentials", 403) };
  return { session, response: null };
}

async function signedPreview(database: ReturnType<typeof createPrivilegedClient>, path: string | null) {
  if (!path) return null;
  const { data, error } = await database.storage
    .from(bucket)
    .createSignedUrl(path, 60 * 60);
  return error ? null : data.signedUrl;
}

export async function GET(request: Request) {
  const guard = await guardRecruitment(request, "member-media-read", 30);
  if (guard) return guard;
  const params = new URL(request.url).searchParams;

  if (params.get("admin") === "true") {
    const parsed = adminQuerySchema.safeParse(Object.fromEntries(params));
    if (!parsed.success) return apiError("invalid");
    const { response } = await adminSession();
    if (response) return response;
    try {
      const database = createPrivilegedClient();
      const from = (parsed.data.page - 1) * 50;
      const { data, error, count } = await database
        .from("recruitment_member_media")
        .select("id,member_id,media_kind,storage_path,external_url,caption,is_enabled,is_published,is_presentation,moderated_off,sort_order,created_at", { count: "exact" })
        .order("created_at", { ascending: false })
        .range(from, from + 49);
      if (error) return apiError("failed", 503);
      const ids = [...new Set((data ?? []).map((item) => item.member_id))];
      const { data: members, error: membersError } = ids.length
        ? await database
            .from("recruitment_members")
            .select("user_id,full_name,username,referral_slug")
            .in("user_id", ids)
        : { data: [], error: null };
      if (membersError) return apiError("failed", 503);
      const memberById = new Map((members ?? []).map((member) => [member.user_id, member]));
      const items = await Promise.all((data ?? []).map(async (item) => ({
        id: item.id,
        member_id: item.member_id,
        member_name: memberById.get(item.member_id)?.full_name ?? "",
        username: memberById.get(item.member_id)?.username ?? "",
        referral_slug: memberById.get(item.member_id)?.referral_slug ?? "",
        media_kind: item.media_kind,
        preview_url: item.external_url ?? await signedPreview(database, item.storage_path),
        embed_url: item.external_url,
        caption: item.caption,
        is_enabled: item.is_enabled,
        is_published: item.is_published,
        is_presentation: item.is_presentation,
        moderated_off: item.moderated_off,
        sort_order: item.sort_order,
        created_at: item.created_at,
      })));
      return Response.json({ items, page: parsed.data.page, total: count ?? 0, has_more: from + items.length < (count ?? 0) }, {
        headers: { "Cache-Control": "no-store" },
      });
    } catch {
      return apiError("setup", 503);
    }
  }

  const session = await recruitmentSession();
  if (session.error) return apiError(session.error, session.status);
  const { data, error } = await session.supabase
    .from("recruitment_member_media")
    .select("id,media_kind,storage_path,external_url,caption,is_enabled,is_published,is_presentation,moderated_off,sort_order,created_at")
    .eq("member_id", session.user!.id)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true })
    .limit(maximumItems);
  if (error) return apiError("failed", 503);
  const items = await Promise.all((data ?? []).map(async (item) => ({
    id: item.id,
    media_kind: item.media_kind,
    preview_url: item.external_url ?? await session.supabase.storage
      .from(bucket)
      .createSignedUrl(item.storage_path!, 60 * 60)
      .then(({ data: signed, error: signError }) => signError ? null : signed.signedUrl),
    embed_url: item.external_url,
    caption: item.caption,
    is_enabled: item.is_enabled,
    is_published: item.is_published,
    is_presentation: item.is_presentation,
    moderated_off: item.moderated_off,
    sort_order: item.sort_order,
    created_at: item.created_at,
  })));
  return Response.json({ items }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const guard = await guardRecruitment(request, "member-media-create", 12);
  if (guard) return guard;
  const session = await recruitmentSession();
  if (session.error) return apiError(session.error, session.status);

  try {
    const input = memberPromotionCreateSchema.parse(await readJson(request));
    const { count, error: countError } = await session.supabase
      .from("recruitment_member_media")
      .select("id", { count: "exact", head: true })
      .eq("member_id", session.user!.id);
    if (countError) return apiError("failed", 503);
    if ((count ?? 0) >= maximumItems) return apiError("limit", 409);

    let storagePath: string | null = null;
    let externalUrl: string | null = null;
    if (input.external_url) {
      externalUrl = promotionVideoEmbedUrl(input.external_url);
      if (!externalUrl) return apiError("invalid");
    } else {
      storagePath = input.storage_path ?? "";
      const expectedPrefix = `${session.user!.id}/`;
      const filename = storagePath.startsWith(expectedPrefix)
        ? storagePath.slice(expectedPrefix.length)
        : "";
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp|mp4|webm)$/.test(filename))
        return apiError("invalid");
      const extension = filename.split(".").at(-1)!;
      const isImage = ["jpg", "png", "webp"].includes(extension);
      if ((input.media_kind === "image") !== isImage) return apiError("invalid");

      const { data: file, error: downloadError } = await session.supabase.storage
        .from(bucket)
        .download(storagePath);
      if (downloadError || !file || file.size === 0 || file.size > maximumBytes)
        return apiError("invalid", 413);
      const detected = await fileTypeFromBuffer(new Uint8Array(await file.arrayBuffer()));
      if (!detected || detected.mime !== Object.entries(uploadMimeExtensions).find(([, ext]) => ext === extension)?.[0])
        return apiError("invalid");
    }

    const { data, error } = await session.supabase
      .from("recruitment_member_media")
      .insert({
        member_id: session.user!.id,
        media_kind: input.media_kind,
        storage_path: storagePath,
        external_url: externalUrl,
        caption: input.caption,
      })
      .select("id")
      .single();
    if (error) {
      if (storagePath)
        await session.supabase.storage.from(bucket).remove([storagePath]);
      return apiError("failed", 503);
    }
    return Response.json({ id: data.id }, { status: 201 });
  } catch (error) {
    return portalRequestError(error);
  }
}

export async function PATCH(request: Request) {
  const guard = await guardRecruitment(request, "member-media-update", 30);
  if (guard) return guard;
  const adminMode = new URL(request.url).searchParams.get("admin") === "true";

  if (adminMode) {
    const { session, response } = await adminSession();
    if (response) return response;
    try {
      const input = moderationSchema.parse(await readJson(request));
      const database = createPrivilegedClient();
      const { data, error } = await database
        .from("recruitment_member_media")
        .update({
          moderated_off: input.moderated_off,
          ...(input.moderated_off ? { is_presentation: false } : {}),
          updated_at: new Date().toISOString(),
        })
        .eq("id", input.id)
        .select("id")
        .maybeSingle();
      if (error) return apiError("failed", 503);
      if (!data) return apiError("not_found", 404);
      await database.from("recruitment_audit").insert({
        actor_id: session.user!.id,
        action: input.moderated_off ? "promotion_media.disabled" : "promotion_media.restored",
        entity_id: input.id,
        metadata: { moderated_off: input.moderated_off },
      });
      return Response.json({ ok: true });
    } catch (error) {
      return portalRequestError(error);
    }
  }

  const session = await recruitmentSession();
  if (session.error) return apiError(session.error, session.status);
  try {
    const input = memberPromotionUpdateSchema.parse(await readJson(request));
    const { id, is_presentation, ...changes } = input;
    if (is_presentation === true) {
      const { error: selectionError } = await session.supabase.rpc(
        "recruitment_choose_presentation_media",
        { p_media_id: id },
      );
      if (selectionError)
        return apiError(selectionError.code === "22023" ? "invalid" : "failed", selectionError.code === "22023" ? 409 : 503);
    }
    const updates = {
      ...changes,
      ...(is_presentation === false ? { is_presentation: false } : {}),
      ...(changes.is_enabled === false || changes.is_published === false
        ? { is_presentation: false }
        : {}),
    };
    if (!Object.keys(updates).length) return Response.json({ ok: true });
    const { data, error } = await session.supabase
      .from("recruitment_member_media")
      .update(updates)
      .eq("id", id)
      .eq("member_id", session.user!.id)
      .select("id")
      .maybeSingle();
    if (error) return apiError("failed", 503);
    if (!data) return apiError("not_found", 404);
    return Response.json({ ok: true });
  } catch (error) {
    return portalRequestError(error);
  }
}

export async function DELETE(request: Request) {
  const guard = await guardRecruitment(request, "member-media-delete", 15);
  if (guard) return guard;
  const adminMode = new URL(request.url).searchParams.get("admin") === "true";
  try {
    const input = deleteSchema.parse(await readJson(request));
    if (adminMode) {
      const { session, response } = await adminSession();
      if (response) return response;
      const database = createPrivilegedClient();
      const { data: media, error: lookupError } = await database
        .from("recruitment_member_media")
        .select("id,storage_path")
        .eq("id", input.id)
        .maybeSingle();
      if (lookupError) return apiError("failed", 503);
      if (!media) return apiError("not_found", 404);
      const { error } = await database
        .from("recruitment_member_media")
        .delete()
        .eq("id", input.id);
      if (error) return apiError("failed", 503);
      if (media.storage_path)
        await database.storage.from(bucket).remove([media.storage_path]);
      await database.from("recruitment_audit").insert({
        actor_id: session.user!.id,
        action: "promotion_media.deleted",
        entity_id: input.id,
      });
      return Response.json({ ok: true });
    }

    const session = await recruitmentSession();
    if (session.error) return apiError(session.error, session.status);
    const { data: media, error: lookupError } = await session.supabase
      .from("recruitment_member_media")
      .select("id,storage_path")
      .eq("id", input.id)
      .eq("member_id", session.user!.id)
      .maybeSingle();
    if (lookupError) return apiError("failed", 503);
    if (!media) return apiError("not_found", 404);
    const { error } = await session.supabase
      .from("recruitment_member_media")
      .delete()
      .eq("id", input.id)
      .eq("member_id", session.user!.id);
    if (error) return apiError("failed", 503);
    if (media.storage_path)
      await session.supabase.storage.from(bucket).remove([media.storage_path]);
    return Response.json({ ok: true });
  } catch (error) {
    return portalRequestError(error);
  }
}
