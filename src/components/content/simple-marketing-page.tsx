"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/i18n/language-context";
import type { Language } from "@/i18n/dictionaries";

type SimpleMarketingPageProps = {
  eyebrow: string;
  title: string;
  description: string;
  items: { title: string; body: string }[];
};

type LocalizedPageCopy = Omit<SimpleMarketingPageProps, "items"> & {
  items: SimpleMarketingPageProps["items"];
};

const localizedPages: Record<string, Partial<Record<Language, LocalizedPageCopy>>> = {
  "/about": {
    fr: { eyebrow: "À propos de Comipro", title: "Une plateforme pour les services numériques, les interventions terrain, le commerce et l’accompagnement des entreprises.", description: "Comipro met les clients en relation avec des prestataires fiables grâce à des demandes structurées, au suivi des paiements et des commandes, et à un espace d’assistance.", items: [
      { title: "Une plateforme coordonnée", body: "Les clients découvrent les services, envoient leur demande au moment voulu et suivent leurs dossiers depuis leur espace." },
      { title: "Une offre structurée", body: "Le catalogue distingue les services en ligne, les interventions selon le pays, le commerce, la location et les solutions pour les entreprises." },
      { title: "Un suivi clair", body: "Chaque commande peut passer par l’examen, le devis, le paiement, l’exécution, la validation du client et la clôture, avec un historique visible." },
    ] },
    ar: { eyebrow: "نبذة عن Comipro", title: "منصة واحدة للخدمات الرقمية والأعمال الميدانية والتجارة ومساندة الشركات.", description: "تربط Comipro العملاء بخدمات موثوقة عبر طلبات منظمة ومتابعة حالة الدفع والطلبات وقنوات الدعم.", items: [
      { title: "منصة موحدة", body: "يمكن للعملاء تصفح الخدمات وتقديم طلباتهم عند الاستعداد ومتابعة الأعمال الجارية من حساباتهم." },
      { title: "خدمات منظمة", body: "يفصل الدليل بين الخدمات الرقمية المتاحة عالميًا والخدمات الميدانية حسب البلد والتجارة والإيجار وحلول الشركات." },
      { title: "متابعة واضحة", body: "يمكن أن تمر كل خدمة بالمراجعة وعرض السعر والدفع والتنفيذ ومراجعة العميل والإتمام مع سجل زمني ظاهر." },
    ] },
  },
  "/faq": {
    fr: { eyebrow: "FAQ", title: "Questions fréquentes sur Comipro.", description: "Ces réponses décrivent le fonctionnement actuel de la plateforme, sans promesse non vérifiée.", items: [
      { title: "Puis-je consulter les services sans compte ?", body: "Oui. Un compte est demandé uniquement pour envoyer ou gérer une commande." },
      { title: "Les services en ligne sont-ils mondiaux ?", body: "Oui, sauf restriction indiquée sur un service précis." },
      { title: "Comment fonctionnent les services sur place ?", body: "Choisissez d’abord un pays pris en charge. Le Maroc, la France et la Mauritanie sont disponibles dans le parcours initial." },
      { title: "Puis-je payer en ligne ?", body: "Les moyens proposés actuellement sont le paiement en espèces et le virement bancaire. Une passerelle de paiement nécessiterait une configuration distincte." },
      { title: "Comment suivre une commande ?", body: "Utilisez la référence et l’adresse e-mail sur la page Suivre une commande pour voir son statut général, ou connectez-vous pour accéder aux détails." },
      { title: "Puis-je réserver une location ici ?", body: "Le service de location redirige vers Rentiliya, la plateforme dédiée." },
    ] },
    ar: { eyebrow: "الأسئلة الشائعة", title: "أسئلة متكررة حول Comipro.", description: "توضح الإجابات أدناه طريقة عمل المنصة حاليًا دون تقديم وعود غير مؤكدة.", items: [
      { title: "هل يمكنني تصفح الخدمات دون حساب؟", body: "نعم. يلزم تسجيل الدخول فقط عند إرسال طلب خدمة أو إدارته." },
      { title: "هل الخدمات الرقمية متاحة عالميًا؟", body: "نعم، ما لم يذكر قيد خاص بخدمة معينة." },
      { title: "كيف أطلب الخدمات الميدانية؟", body: "اختر أولًا بلدًا مدعومًا. تشمل المرحلة الأولى المغرب وفرنسا وموريتانيا." },
      { title: "هل يمكن الدفع عبر الإنترنت؟", body: "طرق الدفع المتاحة حاليًا هي الدفع نقدًا والتحويل البنكي. وتتطلب بوابات الدفع الإلكترونية إعدادًا منفصلًا." },
      { title: "كيف أتابع طلبي؟", body: "أدخل رقم الطلب والبريد الإلكتروني في صفحة تتبع الطلب لمعرفة الحالة العامة، أو سجل الدخول لعرض التفاصيل." },
      { title: "هل يمكنني طلب خدمة الإيجار من هنا؟", body: "ينقلك رابط خدمات الإيجار إلى Rentiliya، المنصة المخصصة لذلك." },
    ] },
  },
  "/countries/morocco": {
    fr: { eyebrow: "Maroc", title: "Services numériques et terrain disponibles au Maroc.", description: "Le Maroc est pris en charge pour les services en ligne, la coordination terrain, le commerce et la location.", items: [
      { title: "Services en ligne", body: "Marketing, design, développement, IA et conseil aux entreprises peuvent être demandés depuis n’importe quel pays." },
      { title: "Services sur place", body: "Les demandes de sécurité, maintenance, installation, construction, impression, transport et assistance locale sont étudiées selon la ville et le périmètre." },
      { title: "Paiement", body: "Les paiements en espèces ou par virement sont proposés lorsqu’ils sont configurés pour le service choisi." },
    ] },
    ar: { eyebrow: "المغرب", title: "خدمات رقمية وميدانية متاحة في المغرب.", description: "يدعم المسار في المغرب الخدمات الرقمية والتنسيق الميداني والتجارة والإيجار.", items: [
      { title: "الخدمات الرقمية", body: "يمكن طلب خدمات التسويق والتصميم والتطوير والذكاء الاصطناعي والأعمال من أي مكان." },
      { title: "الخدمات الميدانية", body: "تُراجع طلبات الأمن والصيانة والتركيب والبناء والطباعة والنقل والدعم المحلي وفق المدينة ونطاق العمل." },
      { title: "الدفع", body: "تتوفر طرق الدفع نقدًا أو عبر التحويل البنكي عند إعدادها للخدمة المختارة." },
    ] },
  },
  "/countries/france": {
    fr: { eyebrow: "France", title: "Des demandes de services adaptées au territoire français.", description: "La France est prise en charge pour les services en ligne mondiaux et les services terrain admissibles.", items: [
      { title: "Examen des demandes", body: "Les demandes terrain sont évaluées selon le service, la ville, le calendrier et les possibilités opérationnelles." },
      { title: "Services numériques", body: "Les services en ligne sont accessibles sans restriction géographique, sauf indication contraire sur la fiche du service." },
      { title: "Assistance", body: "Les clients suivent les mises à jour, les messages et le statut du paiement depuis leur espace." },
    ] },
    ar: { eyebrow: "فرنسا", title: "طلبات خدمات تراعي ظروف العمل في فرنسا.", description: "تدعم فرنسا الخدمات الرقمية العالمية والخدمات الميدانية المؤهلة.", items: [
      { title: "مراجعة الطلب", body: "تُراجع الطلبات الميدانية بحسب نوع الخدمة والمدينة والموعد والإمكانات التشغيلية." },
      { title: "الخدمات الرقمية", body: "تتوفر الخدمات الرقمية دون قيود جغرافية، ما لم توضح صفحة الخدمة خلاف ذلك." },
      { title: "الدعم", body: "يتابع العملاء التحديثات والرسائل وحالة الدفع من حساباتهم." },
    ] },
  },
  "/countries/mauritania": {
    fr: { eyebrow: "Mauritanie", title: "Les services Comipro pour les demandes en Mauritanie.", description: "La Mauritanie est intégrée au parcours initial pour les services en ligne et les demandes terrain admissibles.", items: [
      { title: "Examen selon le pays", body: "Les interventions terrain sont étudiées selon le lieu, le calendrier, les ressources et la catégorie de service." },
      { title: "Commerce et logistique", body: "Les demandes d’import-export, d’approvisionnement, de commerce et de transport peuvent suivre le parcours du pays." },
      { title: "Suivi", body: "Chaque demande acceptée peut être suivie au moyen de sa référence, du statut dans l’espace client et des messages d’assistance." },
    ] },
    ar: { eyebrow: "موريتانيا", title: "خدمات Comipro للطلبات في موريتانيا.", description: "تدعم موريتانيا في المرحلة الأولى الخدمات الرقمية والطلبات الميدانية المؤهلة.", items: [
      { title: "مراجعة حسب البلد", body: "تُراجع الأعمال الميدانية وفق الموقع والموعد وتوفر الموارد وفئة الخدمة." },
      { title: "التجارة والخدمات اللوجستية", body: "يمكن توجيه طلبات الاستيراد والتصدير والتوريد والتجارة والنقل عبر مسار البلد." },
      { title: "التتبع", body: "يمكن متابعة كل طلب مقبول باستخدام رقمه وحالته في حساب العميل ورسائل الدعم." },
    ] },
  },
  "/how-it-works": {
    fr: { eyebrow: "Le processus", title: "De la découverte d’un service à la livraison suivie.", description: "Comipro permet de parcourir les services publiquement, puis sécurise la commande, l’examen du paiement, les échanges et le suivi de livraison dans l’espace client.", items: [
      { title: "1. Choisir un service", body: "Parcourez les services en ligne ou filtrez les services terrain selon le pays." },
      { title: "2. Décrire le besoin", body: "Précisez le travail, le lieu, le calendrier, les fichiers et le moyen de paiement souhaité." },
      { title: "3. Suivre l’exécution", body: "Consultez les changements de statut, les messages, le paiement et la livraison depuis votre espace." },
    ] },
    ar: { eyebrow: "آلية العمل", title: "من استكشاف الخدمة إلى تسليم يمكن تتبعه.", description: "تتيح Comipro تصفح الخدمات للجميع، ثم تنظم تقديم الطلب ومراجعة الدفع والمراسلات وتتبع التسليم ضمن حساب العميل.", items: [
      { title: "١. اختر الخدمة", body: "تصفح الخدمات الرقمية أو رشّح الخدمات الميدانية بحسب البلد." },
      { title: "٢. اشرح طلبك", body: "وضّح العمل والموقع والموعد والملفات وطريقة الدفع المفضلة." },
      { title: "٣. تابع التنفيذ", body: "اطّلع على تغييرات الحالة والرسائل والدفع والتسليم من حسابك." },
    ] },
  },
  "/solutions": {
    fr: { eyebrow: "Solutions", title: "Des parcours de service adaptés à chaque besoin.", description: "Comipro organise les services numériques, terrain, commerciaux et professionnels autour des demandes, validations, paiements et suivis clients.", items: [
      { title: "Startups", body: "Accompagnement au lancement : identité, sites web, automatisation, marketing, tableaux de bord et premiers outils opérationnels." },
      { title: "Entreprises", body: "Commandes centralisées, statuts, assistance, coordination des équipes et opérations de service reproductibles." },
      { title: "Particuliers", body: "Accès simple aux services en ligne et aux interventions par pays, avec un suivi clair des demandes." },
    ] },
    ar: { eyebrow: "الحلول", title: "مسارات خدمات تناسب احتياجات العملاء المختلفة.", description: "تنظم Comipro الخدمات الرقمية والميدانية والتجارية وخدمات الأعمال بما يلائم طريقة طلبها واعتمادها ودفعها ومتابعتها.", items: [
      { title: "الشركات الناشئة", body: "دعم الإطلاق عبر الهوية والمواقع والأتمتة والتسويق ولوحات المعلومات والأنظمة التشغيلية الأولى." },
      { title: "الشركات", body: "طلبات مركزية ومتابعة للحالة ودعم وتنسيق للفِرق وعمليات خدمات قابلة للتكرار." },
      { title: "الأفراد", body: "وصول بسيط إلى الخدمات الرقمية والميدانية حسب البلد مع تتبع واضح للطلبات." },
    ] },
  },
  "/solutions/companies": {
    fr: { eyebrow: "Entreprises", title: "Coordonnez vos demandes de service depuis un espace opérationnel unique.", description: "Utilisez Comipro pour découvrir les services, suivre les commandes, échanger avec l’assistance et gérer les étapes opérationnelles.", items: [
      { title: "Demandes centralisées", body: "Chaque demande est associée à un statut, un historique, un état de paiement et un canal d’assistance." },
      { title: "Services aux entreprises", body: "Conseil, études de marché, configuration CRM, assistance client et automatisation." },
      { title: "Parcours par pays", body: "Les services terrain peuvent dépendre du pays, de la ville, du calendrier et des capacités disponibles." },
    ] },
    ar: { eyebrow: "الشركات", title: "نسّق طلبات الخدمات عبر مساحة تشغيل موحدة.", description: "استخدم Comipro لاكتشاف الخدمات وتتبع الطلبات والتواصل مع الدعم وإدارة مراحل العمل.", items: [
      { title: "طلبات مركزية", body: "يرتبط كل طلب بحالة وسجل زمني وحالة دفع وقناة للدعم." },
      { title: "خدمات الأعمال", body: "استشارات وأبحاث سوق وإعداد CRM وأنظمة دعم العملاء والأتمتة." },
      { title: "مسارات حسب البلد", body: "قد تتحدد الخدمات الميدانية بحسب البلد والمدينة والموعد والطاقة التشغيلية." },
    ] },
  },
  "/solutions/individuals": {
    fr: { eyebrow: "Particuliers", title: "Trouvez un service, décrivez votre besoin et suivez le résultat.", description: "Les particuliers peuvent parcourir les services librement et créer un compte uniquement pour envoyer ou gérer une commande.", items: [
      { title: "Découvrir avant de s’inscrire", body: "Comparez les services en ligne et terrain sans vous connecter." },
      { title: "Décrire clairement le besoin", body: "Indiquez le pays, la ville, les critères, les fichiers et le moyen de paiement souhaité." },
      { title: "Suivre en toute sécurité", body: "Utilisez la référence et l’adresse e-mail pour un statut public simplifié, ou connectez-vous pour les détails." },
    ] },
    ar: { eyebrow: "الأفراد", title: "اعثر على خدمة واشرح احتياجك وتابع النتيجة.", description: "يمكن للأفراد تصفح الخدمات بحرية وإنشاء حساب عند الرغبة في إرسال الطلب أو إدارته فقط.", items: [
      { title: "تصفح قبل التسجيل", body: "قارن الخدمات الرقمية والميدانية دون تسجيل الدخول." },
      { title: "اشرح احتياجك بوضوح", body: "أدخل البلد والمدينة والمتطلبات والملفات وطريقة الدفع المفضلة." },
      { title: "متابعة آمنة", body: "استخدم رقم الطلب والبريد الإلكتروني لمعرفة الحالة العامة أو سجل الدخول لعرض التفاصيل." },
    ] },
  },
  "/solutions/startups": {
    fr: { eyebrow: "Startups", title: "Lancez votre activité sans multiplier les prestataires isolés.", description: "Demandez des services de marque, de développement web et mobile, de marketing, d’IA et d’automatisation depuis une même plateforme.", items: [
      { title: "Identité de lancement", body: "Marque, logo, messages, interface et contenus de départ." },
      { title: "Socle produit", body: "Sites web, pages d’atterrissage, tableaux de bord, intégrations et maintenance." },
      { title: "Outils de croissance", body: "Publicité, référencement, e-mail, CRM et processus automatisés." },
    ] },
    ar: { eyebrow: "الشركات الناشئة", title: "ابدأ مشروعك دون توزيع العمل بين مزودين متفرقين.", description: "اطلب خدمات الهوية وتطوير المواقع والتطبيقات والتسويق والذكاء الاصطناعي والأتمتة عبر منصة واحدة.", items: [
      { title: "هوية الانطلاق", body: "العلامة والشعار والرسائل والواجهة والمواد التعريفية." },
      { title: "أساس المنتج", body: "مواقع وصفحات هبوط ولوحات معلومات وتكاملات وصيانة." },
      { title: "أنظمة النمو", body: "إعلانات وتحسين محركات البحث والبريد الإلكتروني وCRM وسير عمل مؤتمت." },
    ] },
  },
};

export function SimpleMarketingPage({ eyebrow, title, description, items }: SimpleMarketingPageProps) {
  const pathname = usePathname();
  const { language } = useLanguage();
  const copy: SimpleMarketingPageProps = localizedPages[pathname]?.[language] ?? { eyebrow, title, description, items };
  return (
    <main lang={language} dir={language === "ar" ? "rtl" : "ltr"} className="min-h-screen bg-background pt-24 pb-24">
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="rounded-[2rem] border border-border/60 bg-[#101318] p-8 text-white shadow-2xl sm:p-12">
          <p className="text-sm font-bold uppercase tracking-wider text-emerald-300">{copy.eyebrow}</p>
          <h1 className="mt-3 max-w-4xl text-4xl font-black tracking-tight sm:text-6xl">{copy.title}</h1>
          <p className="mt-5 max-w-2xl text-white/65">{copy.description}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/services" className="rounded-full bg-corporate-green px-6 py-3 text-center text-sm font-black text-white">{{ en: "Explore services", fr: "Découvrir les services", ar: "استكشف الخدمات" }[language]}</Link>
            <Link href="/contact" className="rounded-full border border-white/15 px-6 py-3 text-center text-sm font-black text-white/85">{{ en: "Request custom support", fr: "Demander un accompagnement", ar: "طلب دعم مخصص" }[language]}</Link>
          </div>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {copy.items.map((item) => (
            <article key={item.title} className="rounded-3xl border border-border/60 bg-white p-6 shadow-sm dark:bg-[#1D2027]">
              <h2 className="text-xl font-black">{item.title}</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{item.body}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
