import { z } from "zod";

export const ownMembershipSchema = z.object({
  user_id: z.uuid(), status: z.enum(["pending", "active", "rejected", "suspended"]),
  created_at: z.string(), approved_at: z.string().nullable(),
}).strict();
export type OwnMembership = z.infer<typeof ownMembershipSchema>;
export type MembershipSnapshot = {
  authenticated: boolean; email: string | null; membership: OwnMembership | null;
  error: "unavailable" | "blocked" | null;
};
export const membershipSnapshotSchema = z.object({
  authenticated: z.boolean(), email: z.email().nullable(), membership: ownMembershipSchema.nullable(),
  error: z.enum(["unavailable", "blocked"]).nullable(),
}).strict();
export function membershipView(snapshot: MembershipSnapshot | null, loading: boolean) {
  if (loading || !snapshot) return "loading";
  if (snapshot.error) return snapshot.error;
  return snapshot.membership?.status ?? "none";
}
export const workflowNames = {
  en: { careers: "Careers & Collaborations", members: "Members & Referrals" },
  fr: { careers: "Carrières & collaborations", members: "Membres & parrainage" },
  ar: { careers: "الوظائف والتعاون المهني", members: "الأعضاء والإحالات" },
} as const;

export const membershipText = {
  en: {
    title: workflowNames.en.members,
    approvalTitle: "Pending membership requests",
    approvalDescription: "This list contains requests submitted through the membership form only. User accounts and job applications are managed separately. Only a Super Admin can activate member access.",
    approvalEmpty: "No pending membership requests. To appear here, a person must submit the COMIPRO membership form; creating a regular client account does not create a membership request.",
    approvalCta: "Open membership form",
    purpose: "Create an account and request access to the COMIPRO member network. A Super Admin will review your request before enabling access. This process is separate from applying for a job.",
    none: "Complete the form to create an account and request membership. Your member area will remain unavailable until a Super Admin approves your request.",
    pending: "Your membership request has been submitted and is awaiting manual review.",
    active: "Your membership has been approved. You can now access the member area.",
    rejected: "Your membership request was declined. Contact the team if you would like to request a review.",
    suspended: "Your membership is suspended. Contact the team for next steps.",
    blocked: "This account is not authorized to request membership. Contact support.",
    unavailable: "We couldn’t verify your request. Try again before submitting the form.",
    loading: "Checking your request…", retry: "Refresh status", contact: "Contact the team",
    verification: "Confirm your email address if needed, then sign in to view the current status of your request.",
    verifyOrLogin: "This email is already linked to an account. Sign in to that account, then return to this form to submit a membership request; signing in alone does not create one.",
    number: "Optional when applying. If the number entered is already in use, it will be left blank so a Super Admin can assign a unique number before activation.",
    optional: "optional",
    assignNumber: "Assign a valid, unique COMIPRO membership number before activation.",
    closed: "New membership requests are currently closed. Existing requests remain available to review.",
  },
  fr: {
    title: workflowNames.fr.members,
    approvalTitle: "Demandes d’adhésion en attente",
    approvalDescription: "Cette liste contient uniquement les demandes envoyées via le formulaire d’adhésion. Les comptes utilisateur et les candidatures d’emploi sont gérés séparément. Seul un Super Admin peut activer l’accès aux membres.",
    approvalEmpty: "Aucune demande d’adhésion en attente. Pour apparaître ici, la personne doit envoyer le formulaire d’adhésion COMIPRO ; créer un compte client classique ne crée pas de demande membre.",
    approvalCta: "Ouvrir le formulaire d’adhésion",
    purpose: "Créez votre compte et demandez l’accès au réseau de membres COMIPRO. Un Super Admin vérifiera votre demande avant d’activer votre accès. Ce parcours est distinct d’une candidature à un emploi.",
    none: "Complétez le formulaire pour créer votre compte et demander une adhésion. Votre espace membre restera bloqué jusqu’à l’approbation d’un Super Admin.",
    pending: "Votre demande d'adhésion a été déposée et attend une vérification manuelle.",
    active: "Votre adhésion a été approuvée. Vous pouvez accéder à votre espace membres.",
    rejected: "Votre demande d'adhésion a été refusée. Contactez l'équipe si vous souhaitez demander un réexamen.",
    suspended: "Votre adhésion est suspendue. Contactez l'équipe pour connaître les prochaines étapes.",
    blocked: "Ce compte n'est pas autorisé à demander une adhésion. Contactez l'assistance.",
    unavailable: "Impossible de vérifier votre demande. Réessayez avant de soumettre le formulaire.",
    loading: "Vérification de votre demande…", retry: "Actualiser le statut", contact: "Contacter l'équipe",
    verification: "Confirmez votre adresse e-mail si nécessaire, puis connectez-vous pour consulter le statut actuel de votre demande.",
    verifyOrLogin: "Cette adresse a déjà un compte. Connectez-vous à ce compte, puis revenez sur ce formulaire pour déposer votre demande ; la connexion seule ne crée pas de demande d’adhésion.",
    number: "Facultatif lors de la demande. Si le numéro saisi est déjà utilisé, il sera laissé vide et le Super Admin pourra attribuer un numéro unique avant l’activation.",
    optional: "facultatif",
    assignNumber: "Attribuez un numéro d’adhérent COMIPRO valide et unique avant l’activation.",
    closed: "Les nouvelles demandes d'adhésion sont actuellement fermées. Les demandes existantes restent consultables.",
  },
  ar: {
    title: workflowNames.ar.members,
    approvalTitle: "طلبات العضوية المعلقة",
    approvalDescription: "تعرض هذه القائمة الطلبات المرسلة عبر نموذج العضوية فقط. تُدار حسابات المستخدمين وطلبات التوظيف بشكل منفصل. لا يمكن تفعيل وصول الأعضاء إلا للمسؤول الأعلى.",
    approvalEmpty: "لا توجد طلبات عضوية معلقة. للظهور هنا، يجب إرسال نموذج عضوية COMIPRO؛ إنشاء حساب عميل عادي لا ينشئ طلب عضوية.",
    approvalCta: "فتح نموذج طلب العضوية",
    purpose: "أنشئ حسابًا واطلب الانضمام إلى شبكة أعضاء COMIPRO. سيراجع المسؤول الأعلى طلبك قبل تفعيل الوصول. هذا المسار منفصل عن الترشح الوظيفي.",
    none: "أكمل النموذج لإنشاء حساب وطلب العضوية. ستظل مساحة الأعضاء غير متاحة حتى موافقة المسؤول الأعلى.",
    pending: "تم تقديم طلب عضويتك وهو في انتظار المراجعة اليدوية.",
    active: "تمت الموافقة على عضويتك. يمكنك الدخول إلى مساحة الأعضاء.",
    rejected: "تم رفض طلب عضويتك. تواصل مع الفريق إذا رغبت في طلب إعادة المراجعة.",
    suspended: "عضويتك موقوفة. تواصل مع الفريق لمعرفة الخطوة التالية.",
    blocked: "هذا الحساب غير مخول لطلب العضوية. تواصل مع الدعم.",
    unavailable: "تعذر التحقق من حالة طلبك. أعد المحاولة قبل إرسال النموذج.",
    loading: "جار التحقق من طلبك…", retry: "تحديث الحالة", contact: "التواصل مع الفريق",
    verification: "أكد عنوان بريدك الإلكتروني عند الحاجة، ثم سجل الدخول لمعرفة الحالة الحالية لطلبك.",
    verifyOrLogin: "هذا البريد مرتبط بحساب موجود. سجل الدخول إلى هذا الحساب ثم عُد إلى هذا النموذج لإرسال طلب العضوية؛ تسجيل الدخول وحده لا ينشئ طلبًا.",
    number: "إدخال رقم العضوية اختياري. إذا كان الرقم مستخدمًا، سيُترك فارغًا ويمكن للمسؤول الأعلى تخصيص رقم فريد قبل التفعيل.",
    optional: "اختياري",
    assignNumber: "أدخل رقم عضوية COMIPRO صحيحًا وفريدًا قبل التفعيل.",
    closed: "طلبات العضوية الجديدة مغلقة حاليًا. يمكنك متابعة الطلبات السابقة.",
  },
} as const;
