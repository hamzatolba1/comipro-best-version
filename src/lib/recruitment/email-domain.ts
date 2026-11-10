import { z } from "zod";

export const emailJobStatuses = ["pending", "processing", "sent", "failed"] as const;
export const emailDeliveryStatuses = ["pending", "accepted", "sent", "delayed", "delivered", "bounced", "complained", "failed", "cancelled", "unknown"] as const;
export const emailSnapshotSchema = z.object({
  version: z.literal(1),
  kind: z.enum(["registration", "approved", "application_received", "application_review"]),
  email: z.email().max(254), full_name: z.string().min(2).max(120),
  language: z.enum(["fr", "en", "ar"]),
  status: z.enum(["pending", "active", "rejected", "suspended", "reviewing", "information_requested", "approved"]),
  public_reply: z.string().max(2000),
}).strict();
export const emailPayloadSchema = z.object({
  from: z.string().min(3).max(320).refine((v) => !/[\r\n]/.test(v)),
  to: z.email().max(254), subject: z.string().min(1).max(200), html: z.string().max(32000),
}).strict();
export type EmailPayload = z.infer<typeof emailPayloadSchema>;

export function emailConfiguration(env: Record<string, string | undefined>) {
  const required = ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "EMAIL_PROVIDER", "RESEND_API_KEY", "SMTP_FROM", "NEXT_PUBLIC_SITE_URL"];
  const missing = required.filter((key) => !env[key]?.trim());
  const invalid: string[] = [];
  if (env.EMAIL_PROVIDER && env.EMAIL_PROVIDER !== "resend") invalid.push("EMAIL_PROVIDER");
  if (env.SMTP_FROM && !/^(?:[^<>\r\n]+ <)?[^<>\s@]+@[^<>\s@]+\.[^<>\s@]+>?$/.test(env.SMTP_FROM)) invalid.push("SMTP_FROM");
  if (env.NEXT_PUBLIC_SITE_URL) {
    try {
      const url = new URL(env.NEXT_PUBLIC_SITE_URL);
      if ((url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname))) || url.username || url.password || url.search || url.hash || url.pathname !== "/") invalid.push("NEXT_PUBLIC_SITE_URL");
    } catch { invalid.push("NEXT_PUBLIC_SITE_URL"); }
  }
  return { ready: !missing.length && !invalid.length, missing, invalid, deliveryTracking: !!env.RESEND_WEBHOOK_SECRET, provider: env.EMAIL_PROVIDER === "resend" ? "resend" : null };
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
const copy = {
  en: {
    registration: ["Your membership request is recorded", "Your request is awaiting review. Membership approval and email confirmation are separate steps."],
    approved: ["Your membership is active", "Your member space is now available. Sign in with your existing account."],
    application_received: ["Your membership application is recorded", "Your request has been saved. Track it using the private link you kept when submitting. This email does not replace email confirmation or membership approval."],
    application_review: ["Update on your membership application", "A decision or reply is available for your request. Visit your private tracking page for next steps."],
    login: "Member space", review: "Team reply", status: "Request status",
    states: { pending: "Pending", active: "Active", rejected: "Rejected", suspended: "Suspended", reviewing: "Under review", information_requested: "More information requested", approved: "Approved" },
  },
  fr: {
    registration: ["Votre demande d'adhésion est enregistrée", "Votre demande est en attente de vérification. L'approbation de l'adhésion et la confirmation de votre adresse e-mail sont deux étapes distinctes."],
    approved: ["Votre adhésion est active", "Votre espace membre est accessible. Connectez-vous avec votre compte habituel."],
    application_received: ["Votre candidature d'adhésion est enregistrée", "Votre demande a été enregistrée. Consultez son suivi avec le lien privé conservé lors de l'envoi. Cet e-mail ne remplace pas la validation de votre adresse ni l'approbation de votre adhésion."],
    application_review: ["Mise à jour de votre candidature d'adhésion", "Une décision ou une réponse est disponible pour votre demande. Consultez votre suivi privé pour les prochaines étapes."],
    login: "Espace membres", review: "Réponse de l'équipe", status: "Statut de la demande",
    states: { pending: "En attente", active: "Active", rejected: "Refusée", suspended: "Suspendue", reviewing: "En cours d'examen", information_requested: "Informations complémentaires demandées", approved: "Approuvée" },
  },
  ar: {
    registration: ["تم تسجيل طلب عضويتك", "طلبك في انتظار المراجعة. الموافقة على العضوية وتأكيد عنوان البريد الإلكتروني خطوتان منفصلتان."],
    approved: ["عضويتك نشطة", "يمكنك الدخول إلى مساحة الأعضاء باستخدام حسابك المعتاد."],
    application_received: ["تم تسجيل طلب الانضمام", "تم حفظ طلبك. تابع حالته عبر الرابط الخاص الذي احتفظت به عند الإرسال. لا تحل هذه الرسالة محل تأكيد البريد الإلكتروني أو الموافقة على العضوية."],
    application_review: ["تحديث بشأن طلب الانضمام", "يتوفر قرار أو رد جديد على طلبك. راجع صفحة المتابعة الخاصة لمعرفة الخطوة التالية."],
    login: "مساحة الأعضاء", review: "رد الفريق", status: "حالة الطلب",
    states: { pending: "قيد الانتظار", active: "نشطة", rejected: "مرفوضة", suspended: "موقوفة", reviewing: "قيد المراجعة", information_requested: "معلومات إضافية مطلوبة", approved: "مقبولة" },
  },
} as const;

export function buildEmailPayload(snapshot: unknown, sender: string, site: string): EmailPayload {
  const data = emailSnapshotSchema.parse(snapshot);
  const t = copy[data.language];
  const [subject, message] = t[data.kind];
  const status = data.kind.startsWith("application_") ? `<p>${t.status}: ${t.states[data.status]}</p>` : "";
  const reply = data.public_reply ? `<h2 style="font-size:18px">${t.review}</h2><p style="white-space:pre-wrap">${escapeHtml(data.public_reply)}</p>` : "";
  const html = `<!doctype html><html lang="${data.language}" dir="${data.language === "ar" ? "rtl" : "ltr"}"><body style="margin:0;background:#13151a;color:#f4f5f7;font-family:Arial,sans-serif"><main style="max-width:560px;margin:auto;padding:40px 24px"><p style="color:#55dc9a;font-weight:bold">COMIPRO</p><h1 style="font-size:26px">${escapeHtml(subject)}</h1><p>${escapeHtml(data.full_name)}</p><p style="line-height:1.8">${escapeHtml(message)}</p>${status}${reply}<a style="display:inline-block;padding:14px 20px;background:#1f8a4b;color:white;text-decoration:none;border-radius:6px" href="${escapeHtml(new URL("/recruitment/login", site).href)}">${t.login}</a></main></body></html>`;
  return emailPayloadSchema.parse({ from: sender, to: data.email, subject, html });
}

export type EmailSendResult = { accepted: true; providerId: string } | { accepted: false; code: string; retryable: boolean };
export async function sendEmailPayload(payload: EmailPayload, apiKey: string, jobId: string, fetcher: typeof fetch = fetch): Promise<EmailSendResult> {
  try {
    const response = await fetcher("https://api.resend.com/emails", {
      method: "POST", headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", "Idempotency-Key": `recruitment-${jobId}` },
      body: JSON.stringify(emailPayloadSchema.parse(payload)), signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) return { accepted: false, code: `provider_http_${response.status}`, retryable: response.status === 429 || response.status >= 500 || [401, 403, 408].includes(response.status) };
    const result = await response.json();
    if (typeof result?.id !== "string" || !/^[a-zA-Z0-9_-]{1,200}$/.test(result.id)) return { accepted: false, code: "provider_invalid_response", retryable: true };
    return { accepted: true, providerId: result.id };
  } catch { return { accepted: false, code: "provider_unavailable", retryable: true }; }
}

export type EmailQueueItem = {
  id: string; member_id: string | null; application_id: string | null;
  kind: string; status: typeof emailJobStatuses[number]; delivery_status: typeof emailDeliveryStatuses[number];
  attempts: number; terminal: boolean; last_error: string | null; created_at: string; sent_at: string | null;
  first_attempt_at: string | null; next_attempt_at: string; provider_id: string | null;
};
