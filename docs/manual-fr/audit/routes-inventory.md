# Inventaire des routes

Inventaire de `src/app` au 29 octobre 2026. Les groupes entre parenthèses de Next.js, par exemple `(panel)`, organisent les fichiers et ne font pas partie de l’URL. Les statuts HTTP ci-dessous ont été vérifiés en lecture seule sur les pages publiques listées dans le manuel; les autres routes sont classées par code, pas testées par authentification.

Le dépôt contient **68 fichiers de page** (`page.tsx`), **25 handlers API** sous `/api` et deux autres handlers Next (`/auth/callback` et `/favicon.ico`). Les groupes entre parenthèses ne changent pas l’URL. Les routes dynamiques entre crochets nécessitent une valeur réelle pour être testées.

## Public vérifié sur le domaine Vercel

HTTP 200 lors d’une requête publique GET au 29-10-2026: `/`, `/services`, `/about`, `/recruitment`, `/recruitment/register`, `/recrutement`, `/login`, `/signup`, `/forgot-password`, `/contact`, `/track-order`, `/admin/login`.

Ces réponses 200 prouvent uniquement que la page est servie. Elles ne valident pas une authentification, une écriture en base ou la livraison d’un e-mail.

## Pages publiques repérées dans le dépôt

- `/` : accueil
- `/about` : présentation
- `/services` : catalogue de services
- `/services/[id]` : détail d’un service
- `/services/[id]/order` : demande/commande rattachée à un service
- `/online-services`, `/offline-services` : catalogues en ligne et sur site
- `/countries`, `/countries/france`, `/countries/morocco`, `/countries/mauritania` : pays et disponibilités
- `/solutions`, `/solutions/companies`, `/solutions/individuals`, `/solutions/startups`
- `/how-it-works`, `/faq`, `/contact`, `/support`, `/track-order`
- `/recrutement` : candidature professionnelle publique
- `/recrutement/confidentialite` : confidentialité des candidatures
- `/recruitment` : page d’entrée Membres & parrainage
- `/recruitment/register`, `/recruitment/login`, `/recruitment/reset-password`, `/recruitment/privacy`
- `/recruitment/r/[slug]` : formulaire public de prospect lié à un parrain
- `/login`, `/signup`, `/forgot-password`, `/reset-password`
- `/privacy`, `/terms`, `/legal-notice`, `/cookies`, `/payment-policy`, `/cancellation-policy`, `/refund-policy`

## Pages de compte client (session requise)

- `/dashboard` : aperçu client
- `/dashboard/profile`, `/dashboard/orders`, `/dashboard/messages`, `/dashboard/notifications`
- `/dashboard/saved`, `/dashboard/billing`, `/dashboard/support`, `/dashboard/security`, `/dashboard/settings`
- `/dashboard/services`, `/dashboard/services/create`

## Pages membres (compte plus adhésion active, selon la page)

- `/recruitment/dashboard` : espace personnel et parrainage
- Les écrans d’inscription et de connexion sont publics; l’accès à la partie fonctionnelle est refusé si le membre n’est pas actif.

## Administration

- Connexion : `/admin/login`
- Administration générale : `/admin`, `/admin/orders`, `/admin/customers`, `/admin/customers/[id]`, `/admin/messages`, `/admin/services`, `/admin/users`, `/admin/support`, `/admin/notifications`, `/admin/email-logs`, `/admin/uploads`, `/admin/analytics`
- Adhésions, route réservée au rôle `super_admin` dans le code : `/admin/memberships`
- Recrutement : `/admin/recruitment`, `/admin/recruitment/applications`; un responsable recrutement peut accéder au périmètre accordé sans être administrateur général.

## Routes API, par famille

- Authentification et état : `/api/auth/providers`, `/api/health`
- Client : `/api/orders`, `/api/track-order`, `/api/contact`, `/api/messages`, `/api/saved-services`, `/api/support-tickets`
- Administration : `/api/admin/contacts`, `/api/admin/customers`, `/api/admin/orders`, `/api/admin/permissions`, `/api/admin/services`, `/api/admin/users`
- Recrutement et membres : `/api/recruitment/applications`, `/api/recruitment/auth`, `/api/recruitment/email`, `/api/recruitment/journey`, `/api/recruitment/manage`, `/api/recruitment/media`, `/api/recruitment/membership`
- Opportunités : `/api/opportunities/applications`, `/api/opportunities/content`, `/api/opportunities/settings`
- Courrier : `/api/webhooks/resend`

Les handlers API ne sont pas des pages à ouvrir manuellement. Ils appliquent des règles d’authentification, de validation et de limitation propres à l’action.

Autres handlers Next hors API: `src/app/auth/callback/route.ts` gère le retour de session d’authentification; `src/app/favicon.ico/route.ts` sert l’icône du site. Ils ne sont pas comptés dans les 68 pages ni dans les 25 routes API.
