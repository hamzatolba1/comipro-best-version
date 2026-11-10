# Workflows réels repérés

## Parcours client

Accueil ou menu Services → catalogue public → fiche service → formulaire de commande → connexion/inscription requise pour envoyer → création de commande au statut `submitted` → tableau de bord client et suivi. Pour une prestation hors ligne, le serveur doit confirmer que le pays fourni appartient aux pays associés au service. Le choix de paiement dans le code accepte `cash` ou `bank_transfer`; la première valeur crée un statut `pending_cash`, le virement `awaiting_proof`. Ne pas considérer le choix comme un paiement effectué.

## Candidature professionnelle

`/recrutement` → nom, téléphone, ville/localisation et domaine obligatoires; e-mail et expérience/motivation facultatifs selon formulaire → consentement → envoi → soumission gérée par API et stockage dans les tables de candidature/événement. État du parcours public suit `new`, `reviewing`, `shortlisted`, `accepted`, `rejected` dans les contrôles de code. Une candidature n’accorde ni compte membre ni droits admin. L’audit n’a pas envoyé de vraie candidature.

## Adhésion et activation

`/recruitment` → CTA Demander une adhésion → `/recruitment/register` → nom, nom d’utilisateur, ville, téléphone international, e-mail, mot de passe (minimum 12 caractères) et numéro adhérent facultatif à l’envoi. La demande est associée au compte et reste `pending`. Un e-mail doit être confirmé si la configuration Auth le requiert. Le Super Admin examine la ligne sur `/admin/memberships`, ajoute un numéro valide et unique si nécessaire puis décide. L’activation n’est permise que si les vérifications de la base correspondantes sont satisfaites. Le profil reste un rôle global `client`; l’accès membre dépend de `recruitment_members.status = active`.

## Parrainage / prospect

Un membre actif voit un lien de parrainage dérivé de son identifiant lisible (`referral_slug`) et peut copier ou partager le lien. La route `/recruitment/r/[slug]` présente une demande de prospect; l’API valide consentement, nom, téléphone, ville, pays, intérêt (`products`, `opportunity`, `both`) et langue (`ar`, `fr`). L’attribution membre est côté serveur. Le membre peut gérer ses prospects et leur statut: `new`, `contacted`, `follow_up`, `joined`, `not_interested`; écriture protégée. L’interface peut afficher des données limitées aux responsables selon permissions.

## Espace opportunités

API séparées: `/api/opportunities/applications`, `/content`, `/settings`. Les états de candidature adhésion/opportunités sont `pending`, `reviewing`, `information_requested`, `approved`, `rejected`. Le contenu accepte `opportunity`, `announcement`, `product`, `resource`, `draft`, `published`, `archived`, avec visibilité `public` ou `members`; fichiers liés exigent visibilité membre. Le manuel ne prétend pas que des opportunités particulières sont publiées actuellement.

## Commande et suivi

La référence est du type `CMP-AAAAMMJJ-XXXXXX`. Transitions d’état autorisées, source `src/lib/orders/status.ts`:

`draft` → `submitted` → `under_review` → `information_required` ou préparation/envoi du devis → acceptation/refus → paiement à confirmer → planification → travail en cours → examen client → révision ou finalisation. `cancelled` et `refunded` sont également prévus. Chaque état n’est pas librement sélectionnable; les transitions sont validées. Le suivi public utilise une référence et un e-mail, mais son comportement réel n’a pas été testé avec une commande.

Tous les états techniques: `draft`, `submitted`, `under_review`, `information_required`, `quote_prepared`, `quote_sent`, `quote_accepted`, `quote_rejected`, `awaiting_payment`, `payment_under_review`, `payment_approved`, `payment_rejected`, `scheduled`, `in_progress`, `client_review`, `revision_requested`, `completed`, `cancelled`, `refunded`.

## Échanges et e-mails

Message enregistré → notification éventuelle en base → job e-mail outbox → tentative vers Resend → résultat accepté/refusé consigné → webhook peut refléter un événement de livraison si configuré. Ces étapes sont différentes. « En attente », « accepté par Resend » et « livré » ne veulent pas dire la même chose. La configuration privée et une boîte réelle n’ont pas été vérifiées.
