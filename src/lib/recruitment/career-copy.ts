import { applicationConsent, applicationConsentArabic, applicationConsentEnglish, categoryLabels } from "./applications.ts";
import { workflowNames } from "./membership.ts";

export const careerCopy = {
  en: {
    title: workflowNames.en.careers,
    description: "Share your profile and the area in which you would like to work with COMIPRO. Unsolicited applications are welcome.",
    steps: ["Provide your contact details and area of interest.", "Our team will review your application.", "We will contact you if an opportunity matches your profile."],
    note: "No account or CV is needed for this first contact. These areas are not a list of currently open positions. This application does not create a membership.",
    members: workflowNames.en.members, form: "Your application", required: "Fields marked with an asterisk are required.",
    full_name: "Full name", phone: "Phone", city: "City / location", email: "Email address (optional)", category: "Area of interest", choose: "Choose an area", experience: "Professional experience (optional)", motivation: "Motivation / additional information (optional)", consent: applicationConsentEnglish, consentLabel: "Consent",
    categories: { digital: "Digital services", field: "Field services", commercial: "Sales and customer relations", spontaneous: "Unsolicited application" },
    submit: "Submit my application", sending: "Submitting…", privacy: "Application privacy", fields: "Fields to review", success: "Your application has been recorded.", confirmation: "The COMIPRO team will review your application and contact you if your profile matches an opportunity. No automatic acceptance or membership is granted.", reference: "Reference", services: "Explore our services",
    errors: { invalid: "Check the highlighted fields and your phone number.", setup: "Applications are temporarily unavailable. Your information remains in this form. Try again later or contact us.", limit: "Too many attempts. Wait a minute before trying again.", conflict: "This application was already submitted with different information. Reload the page to start a new application.", failed: "Your application could not be sent. Your information is saved; you can try again." },
  },
  fr: {
    title: workflowNames.fr.careers, description: "Présentez votre profil et le domaine dans lequel vous souhaitez collaborer avec COMIPRO. Les candidatures spontanées sont les bienvenues.",
    steps: ["Renseignez vos coordonnées et votre domaine d'intérêt.", "Notre équipe examine votre candidature.", "Nous vous contactons si une opportunité correspond à votre profil."],
    note: "Aucun compte ni CV n'est nécessaire pour ce premier contact. Ces domaines ne constituent pas une liste de postes actuellement ouverts. Cette candidature ne crée pas d'adhésion.",
    members: workflowNames.fr.members, form: "Votre candidature", required: "Les champs marqués d'un astérisque sont obligatoires.",
    full_name: "Nom complet", phone: "Téléphone", city: "Ville / localisation", email: "Adresse e-mail (facultative)", category: "Domaine de candidature", choose: "Choisir un domaine", experience: "Expérience professionnelle (facultative)", motivation: "Motivation / informations complémentaires (facultatives)", consent: applicationConsent, consentLabel: "Consentement",
    categories: categoryLabels, submit: "Envoyer ma candidature", sending: "Envoi en cours…", privacy: "Confidentialité des candidatures", fields: "Champs à vérifier", success: "Votre candidature a bien été enregistrée.", confirmation: "L'équipe COMIPRO examinera votre demande et vous contactera si votre profil correspond à une opportunité. Aucune acceptation automatique ni adhésion n'est effectuée.", reference: "Référence", services: "Découvrir nos services",
    errors: { invalid: "Vérifiez les champs indiqués et votre numéro de téléphone.", setup: "Les candidatures sont momentanément indisponibles. Vos informations restent dans ce formulaire. Réessayez plus tard ou contactez-nous.", limit: "Trop de tentatives. Patientez une minute avant de réessayer.", conflict: "Cette demande a déjà été envoyée avec d'autres informations. Rechargez la page pour une nouvelle candidature.", failed: "L'envoi n'a pas abouti. Vos informations sont conservées ; vous pouvez réessayer." },
  },
  ar: {
    title: workflowNames.ar.careers, description: "قدم ملفك والمجال الذي ترغب في التعاون فيه مع COMIPRO. نرحب بالترشيحات التلقائية.",
    steps: ["أدخل معلومات التواصل ومجال اهتمامك.", "يراجع فريقنا طلب ترشحك.", "نتواصل معك إذا توفرت فرصة مناسبة لملفك."],
    note: "لا يلزم إنشاء حساب أو إرسال سيرة ذاتية في هذه المرحلة. هذه المجالات ليست قائمة بوظائف شاغرة حاليًا. تقديم هذا الطلب لا ينشئ عضوية.",
    members: workflowNames.ar.members, form: "طلب ترشحك", required: "الحقول المشار إليها بنجمة إلزامية.",
    full_name: "الاسم الكامل", phone: "الهاتف", city: "المدينة / الموقع", email: "البريد الإلكتروني (اختياري)", category: "مجال الترشح", choose: "اختر المجال", experience: "الخبرة المهنية (اختيارية)", motivation: "الدوافع / معلومات إضافية (اختيارية)", consent: applicationConsentArabic, consentLabel: "الموافقة",
    categories: { digital: "الخدمات الرقمية", field: "الخدمات الميدانية", commercial: "المبيعات وخدمة العملاء", spontaneous: "ترشح تلقائي" },
    submit: "إرسال طلب الترشح", sending: "جار الإرسال…", privacy: "خصوصية طلبات الترشح", fields: "الحقول المطلوب التحقق منها", success: "تم تسجيل طلب ترشحك بنجاح.", confirmation: "يراجع فريق COMIPRO طلبك ويتواصل معك إذا ناسبت فرصة ملفك. لا يتم قبولك أو منحك عضوية تلقائيًا.", reference: "المرجع", services: "استكشاف خدماتنا",
    errors: { invalid: "تحقق من الحقول المحددة ورقم الهاتف.", setup: "طلبات الترشح غير متاحة مؤقتًا. معلوماتك محفوظة في النموذج. حاول لاحقًا أو تواصل معنا.", limit: "محاولات كثيرة. انتظر دقيقة قبل إعادة المحاولة.", conflict: "سبق إرسال هذا الطلب بمعلومات مختلفة. أعد تحميل الصفحة لطلب جديد.", failed: "لم يكتمل الإرسال. معلوماتك محفوظة ويمكنك إعادة المحاولة." },
  },
} as const;
