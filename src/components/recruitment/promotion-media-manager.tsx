"use client";

import Image from "next/image";
import React from "react";
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Image as ImageIcon,
  ShieldAlert,
  Trash2,
  Upload,
  Video,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { youtubeId } from "@/lib/recruitment/domain";
import { useRecruitmentLanguage } from "./shared";

type MediaItem = {
  id: string;
  media_kind: "image" | "video";
  preview_url: string | null;
  embed_url: string | null;
  caption: string;
  is_enabled: boolean;
  is_published: boolean;
  is_presentation: boolean;
  moderated_off: boolean;
  sort_order: number;
  created_at?: string;
  member_id?: string;
  member_name?: string;
  username?: string;
  referral_slug?: string;
};

const copy = {
  en: {
    title: "My promotional media",
    description: "Choose the images and videos shown on your personal link. You can also select the video shown at the Presentation step. Only YouTube videos and MP4/WebM files support viewing progress tracking.",
    file: "Add an image or video",
    urlTitle: "Add a YouTube or Vimeo video",
    url: "YouTube or Vimeo link",
    caption: "Caption (optional)",
    add: "Add video",
    upload: "Choose a file",
    filesHelp: "PNG, JPEG, WebP, MP4, or WebM · 25 MB maximum · 12 media items",
    publish: "Publish on my link",
    enableItem: "Enable this media",
    moderated: "This media was disabled by an administrator.",
    pending: "Private · not published",
    public: "Published on your link",
    choosePresentation: "Use as presentation video",
    selectedPresentation: "Video shown at the Presentation step",
    presentationNeedsTracking: "For this step, choose a YouTube video or MP4/WebM file so viewing progress can be tracked.",
    empty: "You have not added any content yet.",
    loading: "Loading your content…",
    error: "We couldn’t complete this action. Check your connection and try again.",
    sizeError: "The file must be no larger than 25 MB.",
    delete: "Delete this media",
    confirmDelete: "Permanently delete this media?",
    up: "Move up",
    down: "Move down",
    saveCaption: "Save caption",
    adminTitle: "Member promotional media",
    adminDescription: "Review each member’s media. Disabling an item immediately removes it from public view.",
    by: "By",
    openReferral: "Open referral link",
    disable: "Disable publication",
    restore: "Allow publication",
    remove: "Permanently delete",
    noMedia: "There is no member media to display.",
    loadMore: "Load more",
    disabled: "Disabled by an administrator",
    publicationAllowed: "Publication allowed",
    saved: "Changes saved.",
  },
  fr: {
    title: "Mon contenu promotionnel",
    description: "Choisissez les images et vidéos qui apparaissent sur votre lien personnel. Définissez aussi la vidéo qui sera affichée à l’étape Présentation. Seules les vidéos YouTube et les fichiers MP4/WebM permettent le suivi de lecture.",
    file: "Ajouter une image ou une vidéo",
    urlTitle: "Ajouter une vidéo YouTube ou Vimeo",
    url: "Lien YouTube ou Vimeo",
    caption: "Légende (facultatif)",
    add: "Ajouter la vidéo",
    upload: "Choisir un fichier",
    filesHelp: "PNG, JPEG, WebP, MP4 ou WebM · 25 Mo maximum · 12 médias",
    publish: "Publier sur mon lien",
    enableItem: "Activer ce média",
    moderated: "Ce média a été désactivé par l’administration.",
    pending: "Privé · pas encore publié",
    public: "Publié sur votre lien",
    choosePresentation: "Utiliser comme vidéo de présentation",
    selectedPresentation: "Vidéo affichée à l’étape Présentation",
    presentationNeedsTracking: "Pour cette étape, choisissez une vidéo YouTube ou un fichier MP4/WebM afin de suivre la lecture.",
    empty: "Vous n’avez pas encore ajouté de contenu.",
    loading: "Chargement de votre contenu…",
    error: "Impossible de terminer l’action. Vérifiez votre connexion et réessayez.",
    sizeError: "Le fichier doit faire 25 Mo maximum.",
    delete: "Supprimer ce média",
    confirmDelete: "Supprimer définitivement ce média ?",
    up: "Monter",
    down: "Descendre",
    saveCaption: "Enregistrer la légende",
    adminTitle: "Médias promotionnels des membres",
    adminDescription: "Examinez les médias de chaque membre. La désactivation empêche immédiatement leur affichage public.",
    by: "Par",
    openReferral: "Ouvrir le lien",
    disable: "Désactiver la publication",
    restore: "Autoriser la publication",
    remove: "Supprimer définitivement",
    noMedia: "Aucun média de membre à afficher.",
    loadMore: "Afficher la suite",
    disabled: "Désactivé par l’administration",
    publicationAllowed: "Publication autorisée",
    saved: "Modifications enregistrées.",
  },
  ar: {
    title: "المحتوى الترويجي الخاص بي",
    description: "اختر الصور والفيديوهات التي تظهر في رابطك الشخصي، وحدد الفيديو الذي سيظهر في خطوة التقديم. يمكن تتبع فيديوهات YouTube وملفات MP4/WebM فقط.",
    file: "إضافة صورة أو فيديو",
    urlTitle: "إضافة فيديو من YouTube أو Vimeo",
    url: "رابط YouTube أو Vimeo",
    caption: "وصف (اختياري)",
    add: "إضافة الفيديو",
    upload: "اختيار ملف",
    filesHelp: "PNG أو JPEG أو WebP أو MP4 أو WebM · حتى 25 ميغابايت · 12 ملفًا",
    publish: "النشر على رابطي",
    enableItem: "تفعيل هذه الوسائط",
    moderated: "عطّل المدير هذه الوسائط.",
    pending: "خاص · غير منشور بعد",
    public: "منشور على رابطك",
    choosePresentation: "استخدامه كفيديو التقديم",
    selectedPresentation: "الفيديو المعروض في خطوة التقديم",
    presentationNeedsTracking: "لهذه الخطوة، اختر فيديو YouTube أو ملف MP4/WebM لتتبع المشاهدة.",
    empty: "لم تضف محتوى بعد.",
    loading: "جارٍ تحميل المحتوى…",
    error: "تعذر إتمام العملية. تحقق من الاتصال وحاول مجددًا.",
    sizeError: "يجب ألا يتجاوز الملف 25 ميغابايت.",
    delete: "حذف الوسائط",
    confirmDelete: "هل تريد حذف هذه الوسائط نهائيًا؟",
    up: "تحريك للأعلى",
    down: "تحريك للأسفل",
    saveCaption: "حفظ الوصف",
    adminTitle: "وسائط الأعضاء الترويجية",
    adminDescription: "راجع وسائط الأعضاء. يؤدي التعطيل إلى إخفائها فورًا عن الزوار.",
    by: "بواسطة",
    openReferral: "فتح الرابط",
    disable: "تعطيل النشر",
    restore: "السماح بالنشر",
    remove: "حذف نهائي",
    noMedia: "لا توجد وسائط للأعضاء.",
    loadMore: "عرض المزيد",
    disabled: "معطّل من طرف الإدارة",
    publicationAllowed: "النشر مسموح",
    saved: "تم الحفظ.",
  },
} as const;

async function responseJson(response: Response) {
  return response.json().catch(() => ({}));
}

export function PromotionMediaManager() {
  const { language } = useRecruitmentLanguage();
  const t = copy[language];
  const [items, setItems] = React.useState<MediaItem[]>([]);
  const [url, setUrl] = React.useState("");
  const [caption, setCaption] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [busyId, setBusyId] = React.useState("");
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");

  const load = React.useCallback(async () => {
    const response = await fetch("/api/recruitment/member-media", {
      cache: "no-store",
    });
    const result = await responseJson(response);
    if (!response.ok) throw new Error(String(result.error ?? "failed"));
    setItems(result.items ?? []);
  }, []);

  React.useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const response = await fetch("/api/recruitment/member-media", {
          cache: "no-store",
        });
        const result = await responseJson(response);
        if (!response.ok) throw new Error("failed");
        if (active) setItems(result.items ?? []);
      } catch {
        if (active) setError(t.error);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [load, t.error]);

  async function mutate(method: "PATCH" | "DELETE", body: unknown, id = "") {
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/recruitment/member-media", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await responseJson(response);
      if (!response.ok) throw new Error(String(result.error ?? "failed"));
      await load();
      setNotice("saved");
    } catch {
      setError(t.error);
    } finally {
      setBusyId("");
    }
  }

  async function addVideo(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/recruitment/member-media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ media_kind: "video", external_url: url, caption }),
      });
      const result = await responseJson(response);
      if (!response.ok) throw new Error(String(result.error ?? "failed"));
      setUrl("");
      setCaption("");
      await load();
      setNotice("saved");
    } catch {
      setError(t.error);
    } finally {
      setBusy(false);
    }
  }

  async function uploadFile(file?: File) {
    if (!file) return;
    setError("");
    setNotice("");
    if (file.size > 25 * 1024 * 1024) {
      setError(t.sizeError);
      return;
    }
    const extensions: Record<string, string> = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
      "video/mp4": "mp4",
      "video/webm": "webm",
    };
    const extension = extensions[file.type];
    if (!extension) {
      setError(t.error);
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { data: identity, error: identityError } = await supabase.auth.getUser();
      if (identityError || !identity.user) throw new Error("credentials");
      const path = `${identity.user.id}/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage
        .from("recruitment-member-media")
        .upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) throw uploadError;
      const response = await fetch("/api/recruitment/member-media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          media_kind: file.type.startsWith("image/") ? "image" : "video",
          storage_path: path,
          caption,
        }),
      });
      const result = await responseJson(response);
      if (!response.ok) {
        await supabase.storage.from("recruitment-member-media").remove([path]);
        throw new Error(String(result.error ?? "failed"));
      }
      setCaption("");
      await load();
      setNotice("saved");
    } catch {
      setError(t.error);
    } finally {
      setBusy(false);
    }
  }

  async function reorder(item: MediaItem, direction: -1 | 1) {
    const index = items.findIndex((entry) => entry.id === item.id);
    const otherIndex = index + direction;
    if (index < 0 || otherIndex < 0 || otherIndex >= items.length) return;
    const ordered = [...items];
    [ordered[index], ordered[otherIndex]] = [ordered[otherIndex], ordered[index]];
    setBusyId(item.id);
    setError("");
    try {
      for (const [position, entry] of ordered.entries()) {
        if (entry.sort_order === position) continue;
        const response = await fetch("/api/recruitment/member-media", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: entry.id, sort_order: position }),
        });
        if (!response.ok) throw new Error("failed");
      }
      await load();
    } catch {
      setError(t.error);
      await load().catch(() => {});
    } finally {
      setBusyId("");
    }
  }

  return (
    <section className="space-y-6 border-y border-border py-8" dir={language === "ar" ? "rtl" : "ltr"}>
      <header className="space-y-2">
        <h2 className="text-xl font-semibold">{t.title}</h2>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{t.description}</p>
      </header>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-3">
          <h3 className="font-semibold">{t.file}</h3>
          <label className={`r-secondary inline-flex cursor-pointer ${busy ? "pointer-events-none opacity-60" : ""}`}>
            <Upload size={17} />
            {t.upload}
            <input
              className="sr-only"
              type="file"
              accept="image/png,image/jpeg,image/webp,video/mp4,video/webm"
              disabled={busy || items.length >= 12}
              onChange={(event) => {
                void uploadFile(event.currentTarget.files?.[0]);
                event.currentTarget.value = "";
              }}
            />
          </label>
          <p className="text-xs text-muted-foreground">{t.filesHelp}</p>
        </div>
        <form className="space-y-3" onSubmit={addVideo}>
          <h3 className="font-semibold">{t.urlTitle}</h3>
          <label className="block space-y-2 text-sm">
            <span>{t.url}</span>
            <input className="r-input" type="url" value={url} maxLength={500} required disabled={busy || items.length >= 12} onChange={(event) => setUrl(event.target.value)} />
          </label>
          <label className="block space-y-2 text-sm">
            <span>{t.caption}</span>
            <input className="r-input" value={caption} maxLength={160} disabled={busy || items.length >= 12} onChange={(event) => setCaption(event.target.value)} />
          </label>
          <button type="submit" className="r-button" disabled={busy || items.length >= 12}>
            <Video size={17} />
            {t.add}
          </button>
        </form>
      </div>
      {error && <p className="rounded-md border border-red-900 bg-red-950/40 p-3 text-sm text-red-200" role="alert">{error}</p>}
      {notice && <p className="rounded-md border border-emerald-900 bg-emerald-950/30 p-3 text-sm text-emerald-200" role="status">{t.saved}</p>}
      {loading ? (
        <p role="status" className="animate-pulse text-sm text-muted-foreground">{t.loading}</p>
      ) : items.length === 0 ? (
        <div className="border-t border-border py-6 text-sm text-muted-foreground">{t.empty}</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((item, index) => (
            <article key={item.id} className="space-y-4 rounded-md border border-border bg-card p-4">
              {item.embed_url ? (
                <div className="aspect-video overflow-hidden rounded-md bg-black">
                  <iframe className="size-full" src={item.embed_url} title={item.caption || t.urlTitle} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
                </div>
              ) : item.media_kind === "image" && item.preview_url ? (
                <Image src={item.preview_url} alt={item.caption || t.file} width={960} height={720} unoptimized className="aspect-[4/3] w-full rounded-md object-cover" />
              ) : item.preview_url ? (
                <video className="aspect-video w-full rounded-md bg-black object-contain" src={item.preview_url} controls playsInline preload="metadata" />
              ) : (
                <div className="flex aspect-video items-center justify-center rounded-md bg-muted text-muted-foreground">
                  {item.media_kind === "image" ? <ImageIcon size={28} /> : <Video size={28} />}
                </div>
              )}
              <label className="block space-y-2 text-sm">
                <span>{t.caption}</span>
                <input className="r-input" defaultValue={item.caption} maxLength={160} aria-label={t.caption} onBlur={(event) => {
                  if (event.target.value !== item.caption)
                    void mutate("PATCH", { id: item.id, caption: event.target.value }, item.id);
                }} />
              </label>
              <div className="space-y-3 border-t border-border pt-3">
                <label className="flex items-center gap-3 text-sm">
                  <input type="checkbox" className="size-4 accent-emerald-500" checked={item.is_published} disabled={!!busyId || item.moderated_off} onChange={(event) => void mutate("PATCH", { id: item.id, is_published: event.target.checked }, item.id)} />
                  {t.publish}
                </label>
                <label className="flex items-center gap-3 text-sm">
                  <input type="checkbox" className="size-4 accent-emerald-500" checked={item.is_enabled} disabled={!!busyId} onChange={(event) => void mutate("PATCH", { id: item.id, is_enabled: event.target.checked }, item.id)} />
                  {t.enableItem}
                </label>
                {item.media_kind === "video" && (
                  <label className="flex items-start gap-3 text-sm">
                    <input
                      type="radio"
                      name="member-presentation-video"
                      className="mt-0.5 size-4 accent-emerald-500"
                      checked={item.is_presentation}
                      disabled={
                        !!busyId ||
                        !item.is_enabled ||
                        !item.is_published ||
                        item.moderated_off ||
                        (!!item.embed_url && !youtubeId(item.embed_url))
                      }
                      onChange={() => void mutate("PATCH", { id: item.id, is_presentation: true }, item.id)}
                    />
                    <span className={item.is_presentation ? "font-semibold text-emerald-300" : ""}>
                      {item.is_presentation ? t.selectedPresentation : t.choosePresentation}
                    </span>
                  </label>
                )}
                {item.media_kind === "video" && item.embed_url && !youtubeId(item.embed_url) && (
                  <p className="text-xs text-muted-foreground">{t.presentationNeedsTracking}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  {item.moderated_off ? <span className="inline-flex items-center gap-1 text-amber-300"><ShieldAlert size={14} />{t.moderated}</span> : item.is_published && item.is_enabled ? t.public : t.pending}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                <button className="r-secondary" type="button" aria-label={t.up} title={t.up} disabled={index === 0 || !!busyId} onClick={() => void reorder(item, -1)}><ArrowUp size={16} /></button>
                <button className="r-secondary" type="button" aria-label={t.down} title={t.down} disabled={index === items.length - 1 || !!busyId} onClick={() => void reorder(item, 1)}><ArrowDown size={16} /></button>
                <button className="r-secondary ms-auto" type="button" aria-label={t.delete} title={t.delete} disabled={!!busyId} onClick={() => window.confirm(t.confirmDelete) && void mutate("DELETE", { id: item.id }, item.id)}><Trash2 size={16} /></button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export function PromotionMediaModeration() {
  const { language } = useRecruitmentLanguage();
  const t = copy[language];
  const [items, setItems] = React.useState<MediaItem[]>([]);
  const [page, setPage] = React.useState(1);
  const [hasMore, setHasMore] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [busyId, setBusyId] = React.useState("");
  const [error, setError] = React.useState("");

  const load = React.useCallback(async (targetPage: number, append: boolean) => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/recruitment/member-media?admin=true&page=${targetPage}`, { cache: "no-store" });
      const result = await responseJson(response);
      if (!response.ok) throw new Error("failed");
      setItems((current) => append ? [...current, ...result.items] : result.items);
      setHasMore(result.has_more);
      setPage(targetPage);
    } catch {
      setError(t.error);
    } finally {
      setLoading(false);
    }
  }, [t.error]);

  React.useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const response = await fetch("/api/recruitment/member-media?admin=true&page=1", { cache: "no-store" });
        const result = await responseJson(response);
        if (!response.ok) throw new Error("failed");
        if (active) {
          setItems(result.items ?? []);
          setHasMore(result.has_more === true);
          setPage(1);
        }
      } catch {
        if (active) setError(t.error);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [t.error]);

  async function moderate(item: MediaItem, disabled: boolean) {
    setBusyId(item.id);
    setError("");
    try {
      const response = await fetch("/api/recruitment/member-media?admin=true", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, moderated_off: disabled }),
      });
      if (!response.ok) throw new Error("failed");
      setItems((current) => current.map((row) => row.id === item.id ? { ...row, moderated_off: disabled } : row));
    } catch {
      setError(t.error);
    } finally {
      setBusyId("");
    }
  }

  async function remove(item: MediaItem) {
    if (!window.confirm(t.confirmDelete)) return;
    setBusyId(item.id);
    setError("");
    try {
      const response = await fetch("/api/recruitment/member-media?admin=true", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id }),
      });
      if (!response.ok) throw new Error("failed");
      setItems((current) => current.filter((row) => row.id !== item.id));
    } catch {
      setError(t.error);
    } finally {
      setBusyId("");
    }
  }

  return (
    <section className="space-y-6" dir={language === "ar" ? "rtl" : "ltr"}>
      <header className="space-y-2">
        <h2 className="text-xl font-semibold">{t.adminTitle}</h2>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{t.adminDescription}</p>
      </header>
      {error && <p className="rounded-md border border-red-900 bg-red-950/40 p-3 text-sm text-red-200" role="alert">{error}</p>}
      {!loading && items.length === 0 ? (
        <div className="border-y border-border py-8 text-sm text-muted-foreground">{t.noMedia}</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <article key={item.id} className="space-y-4 rounded-md border border-border bg-card p-4">
              {item.embed_url ? (
                <div className="aspect-video overflow-hidden rounded-md bg-black"><iframe className="size-full" src={item.embed_url} title={item.caption || t.adminTitle} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen /></div>
              ) : item.media_kind === "image" && item.preview_url ? (
                <Image src={item.preview_url} alt={item.caption || t.adminTitle} width={960} height={720} unoptimized className="aspect-[4/3] w-full rounded-md object-cover" />
              ) : item.preview_url ? (
                <video className="aspect-video w-full rounded-md bg-black object-contain" src={item.preview_url} controls playsInline preload="metadata" />
              ) : <div className="flex aspect-video items-center justify-center rounded-md bg-muted">{item.media_kind === "image" ? <ImageIcon /> : <Video />}</div>}
              <div className="space-y-1">
                <p className="font-semibold">{item.member_name || item.username}</p>
                <p className="text-xs text-muted-foreground">{t.by} @{item.username}</p>
                {item.referral_slug && <a className="inline-flex items-center gap-1 text-sm text-emerald-300 hover:underline" href={`/recruitment/r/${item.referral_slug}`} target="_blank" rel="noopener noreferrer">{t.openReferral}<ExternalLink size={14} /></a>}
                {item.caption && <p className="text-sm text-muted-foreground">{item.caption}</p>}
                <p className={`text-xs ${item.moderated_off ? "text-amber-300" : "text-muted-foreground"}`}>{item.moderated_off ? t.disabled : t.publicationAllowed}</p>
              </div>
              <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                <button type="button" className="r-secondary" disabled={busyId === item.id} onClick={() => void moderate(item, !item.moderated_off)}>
                  <ShieldAlert size={16} />{item.moderated_off ? t.restore : t.disable}
                </button>
                <button type="button" className="r-secondary ms-auto" disabled={busyId === item.id} onClick={() => void remove(item)}>
                  <Trash2 size={16} />{t.remove}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
      {loading && <p role="status" className="animate-pulse text-sm text-muted-foreground">{t.loading}</p>}
      {!loading && hasMore && <button type="button" className="r-secondary" onClick={() => void load(page + 1, true)}>{t.loadMore}</button>}
    </section>
  );
}
