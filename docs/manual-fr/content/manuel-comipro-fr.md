# Manuel complet du site COMIPRO

Guide d’utilisation du site public et des espaces selon le rôle. Version de l’audit: 29 octobre 2026.

> Ce guide distingue ce qui a été observé sur le site public de ce qui est déduit du code local. Les pages publiques listées ont été testées sans se connecter et sans envoyer de formulaire. Aucun compte de test autorisé n’était disponible pour ouvrir les tableaux de bord privés. Les captures privées ne sont donc pas reproduites. Le domaine réellement vérifié est `https://comipro-best-version.vercel.app`; le nom `comipro.ma` cité dans le brief n’a pas pu être vérifié.

## Repères rapides

| Je veux… | Où aller ? |
|---|---|
| Découvrir les prestations | `/services` |
| Demander une prestation | Fiche service → commande; connexion nécessaire pour envoyer |
| Créer un compte client | `/signup` |
| Se connecter | `/login` |
| Retrouver son mot de passe | `/forgot-password` |
| Envoyer une candidature professionnelle | `/recrutement` |
| Demander l’adhésion et le parrainage | `/recruitment` puis « Demander une adhésion » |
| Consulter l’espace membre | `/recruitment/dashboard`, si l’adhésion est active |
| Suivre une commande | `/track-order` ou le tableau de bord client |
| Contacter l’équipe | `/contact` ou `/support` |
| Ouvrir le panneau administrateur | `/admin/login`, compte et droits requis |
| Examiner les adhésions | `/admin/memberships`, réservé au Super Admin dans le code |

Les routes sont sensibles aux caractères: `/recruitment` et `/recrutement` sont deux espaces différents.

# PARTIE 1 — Découvrir COMIPRO

COMIPRO est un site de services qui présente des prestations numériques et de terrain, permet de demander une prestation et prévoit des espaces personnels pour suivre les commandes, communiquer et accéder aux fonctions selon le compte. Le site comporte aussi deux parcours distincts: la candidature à une activité professionnelle et l’adhésion au réseau de membres/parrainage.

## Qui utilise le site ?

- **Visiteur** : toute personne sans session. Elle peut consulter les pages publiques, parcourir les services, remplir une candidature ou commencer une demande d’adhésion.
- **Client** : compte d’utilisateur ordinaire. Il peut consulter son tableau de bord et passer une commande après connexion, si son compte n’est pas bloqué.
- **Membre** : compte client auquel est associée une demande d’adhésion. Le statut est indépendant du rôle global. Seul un membre actif peut utiliser les outils de parrainage prévus.
- **Responsable recrutement** : rôle de travail limité aux pages de recrutement, selon les permissions de lecture et, si elle est accordée, d’écriture.
- **Administrateur** : utilisateur disposant de permissions explicites de gestion. Le rôle « admin » n’implique pas automatiquement chaque permission sensible.
- **Super administrateur** : rôle privilégié dans le code. Il peut gérer les accès généraux et traiter les approbations d’adhésion; certaines fonctions restent conditionnées à des vérifications et à des règles serveur.

Un membre n’est donc pas automatiquement un administrateur. La création d’un compte client classique ne dépose pas une demande d’adhésion.

## Carte du site

{{diagram:site-map}}

**Capture 1.** Accueil observé en production. Repère 1: titre et présentation; repère 2: lien « Rejoindre COMIPRO ». Le menu visible conduit aux services, carrières, solutions, pays, processus et assistance. L’entrée Membres n’apparaissait pas dans le menu primaire au moment de l’audit.

![Accueil en production](screenshots/public/production-accueil.png)

## Relation des rôles

{{diagram:roles}}

Les espaces client, membre et administrateur sont séparés par des contrôles de session côté serveur et des permissions. Un visiteur ne doit pas tenter d’ouvrir directement une page privée. Le site doit demander la connexion, limiter l’accès ou rediriger selon le rôle.

# PARTIE 2 — Premiers pas

## Ouvrir et parcourir le site

1. Dans un navigateur récent, ouvrez `https://comipro-best-version.vercel.app`.
2. Attendez que le titre et les boutons de la page soient apparus. Certaines sections sont révélées par une animation après le chargement; une capture trop rapide peut donner l’impression que la page est vide.
3. Sur ordinateur, utilisez la barre de navigation en haut. Sur petit écran, cherchez le bouton de menu (icône à trois lignes), ouvrez-le et choisissez une destination.
4. Pour revenir, utilisez le lien de retour affiché par la page ou le bouton Précédent du navigateur.
5. Pour toute action sensible, vérifiez le titre de la page, le compte connecté et le message de confirmation avant de quitter.

## Reconnaître les commandes

- Un bouton vert est généralement une action principale, par exemple envoyer, enregistrer ou ouvrir une demande.
- Un champ avec astérisque est obligatoire quand le formulaire l’indique.
- Un menu déroulant s’ouvre en cliquant sur la flèche; choisissez une seule valeur.
- Un filtre réduit les résultats affichés, il ne supprime pas les autres éléments.
- Un message d’erreur rouge indique que l’action n’a pas été confirmée. Lisez-le avant de réessayer, surtout pour éviter une double demande.
- Un indicateur de chargement signifie qu’il faut patienter. Ne cliquez pas plusieurs fois pendant l’envoi.

## Utilisation mobile

1. Appuyez sur l’icône de menu pour ouvrir les destinations.
2. Faites défiler verticalement la page. Les tableaux peuvent défiler horizontalement si l’écran est étroit.
3. Touchez le champ, saisissez une valeur puis choisissez le bouton affiché sous le formulaire.
4. Dans les formulaires longs, vérifiez la suite sous la partie visible; le bouton Envoyer peut se trouver plus bas.
5. Si le haut d’une page semble masqué, faites défiler légèrement et utilisez le titre de la page pour vérifier que vous êtes sur le bon parcours.

# PARTIE 3 — Espace public et visiteurs

## Accueil

L’accueil présente la proposition générale du site, avec des accès aux prestations, au fonctionnement et au parcours membre. Pour adhérer, sélectionnez « Rejoindre COMIPRO » sous les boutons principaux. Pour une candidature à un emploi ou une collaboration, utilisez « Careers & Collaborations » dans le menu ou le lien Membres & parrainage séparément dans la page Carrières.

**Résultat attendu :** la page Membres affiche une présentation du réseau, le bouton « Demander une adhésion », une connexion membres et un accès distinct aux candidatures professionnelles. En production, l’accueil a affiché correctement son contenu après le chargement de ses éléments animés.

## Services

1. Ouvrez `/services` depuis le menu ou le bouton « Explore Services ».
2. Parcourez les catégories et fiches disponibles. Les détails peuvent inclure description, disponibilité, prix indicatif ou modalités.
3. Ouvrez une fiche pour vérifier ce qui est réellement inclus et si le service est disponible dans votre pays.
4. Si vous souhaitez commander, ouvrez le formulaire de demande depuis la fiche.
5. Une connexion est nécessaire pour soumettre la demande; le formulaire public n’est pas une commande enregistrée.

Le code contient aussi `/online-services`, `/offline-services`, `/countries` et les pages par pays. Les prestations affichées peuvent varier selon le contenu publié ou la configuration des données. Une liste de services dans le code ne prouve pas que chaque offre est actuellement active en production.

**Capture 2.** Catalogue public observé en production. Repère 1: présentation du catalogue; repère 2: zone de recherche, filtres et catégories. Aucun service n’a été commandé pendant l’audit.

![Catalogue public des services](screenshots/public/production-services.png)

## Présentation, solutions et aide

- `/about` : présentation de COMIPRO.
- `/solutions` et `/solutions/companies`, `/individuals`, `/startups` : pages de solutions par public.
- `/countries` : pages consacrées aux pays répertoriés.
- `/how-it-works` : explication générale du fonctionnement.
- `/faq` : questions courantes.
- `/contact` : formulaire de contact.
- `/support` : entrée d’assistance.
- `/track-order` : formulaire public de recherche d’une commande.

Les pages `/privacy`, `/terms`, `/cookies`, `/legal-notice`, `/payment-policy`, `/refund-policy` et `/cancellation-policy` expliquent les règles correspondantes. Lisez-les avant d’envoyer des données ou de demander une prestation.

## Contacter COMIPRO

1. Ouvrez `/contact`.
2. Complétez les champs demandés et vérifiez l’adresse de réponse.
3. Rédigez une question claire sans inclure de mot de passe, de code de vérification ou de numéro bancaire.
4. Cochez le consentement si le formulaire le demande.
5. Cliquez sur Envoyer une seule fois et attendez la confirmation.
6. Si l’écran indique un échec, notez l’heure et le texte exact du message et contactez l’assistance par un autre canal officiel.

Le formulaire de production n’a pas été soumis pendant cet audit.

**Capture 3.** Formulaire public de contact. Repère 1: coordonnées à renseigner; le panneau à droite indique les canaux d’assistance et pays présentés par l’interface. La capture ne montre pas la fin du formulaire; faites défiler pour atteindre le bouton d’envoi.

![Contact public](screenshots/public/production-contact.png)

## Candidature professionnelle (Carrières)

Cette démarche n’est pas une adhésion et ne crée pas l’espace de parrainage.

{{diagram:recruitment}}

1. Depuis la navigation, choisissez « Careers & Collaborations » ou ouvrez `/recrutement`.
2. Renseignez le nom complet, le téléphone et la ville/localisation demandés.
3. Choisissez le domaine de candidature parmi les choix visibles.
4. Ajoutez, si vous le souhaitez, un e-mail et des informations sur l’expérience ou la motivation.
5. Lisez et acceptez l’information de traitement des données si elle est affichée.
6. Cliquez sur « Envoyer ma candidature », puis attendez le message de résultat.

La page précise que les candidatures spontanées sont acceptées mais ne représentent pas nécessairement des postes ouverts. Les états de gestion définis dans le code incluent nouveau, en examen, présélectionné, accepté et refusé. Ils ne garantissent ni réponse sous un délai donné ni embauche. Aucun vrai dossier n’a été soumis pendant l’audit.

**Capture 4.** Candidature professionnelle. Repère 1: présentation et lien Membres distinct; repère 2: premier champ obligatoire du formulaire. La page se poursuit sous la zone capturée.

![Candidature professionnelle publique](screenshots/public/production-candidature.png)

## Membres & parrainage (entrée publique)

Ouvrez `/recruitment` ou cliquez sur « Rejoindre COMIPRO » depuis l’accueil. Sur la production observée, la page d’accueil comporte ce bouton, la page carrière contient un lien vers Membres & parrainage et le pied de page propose « Demander une adhésion ». Le menu principal de production ne contenait pas encore de lien Membres au moment de l’audit.

Les trois commandes sont distinctes:

- « Demander une adhésion » : création d’une demande membre à approuver.
- « Connexion » : accès à un compte membre existant.
- « Carrières & collaborations » : dépôt d’une candidature professionnelle.

{{diagram:membership}}

**Capture 5.** Page Membres & parrainage. Repère 1: présentation et règle d’approbation; repère 2: bouton pour demander une adhésion. Cette démarche est distincte d’une candidature professionnelle.

![Page Membres et parrainage](screenshots/public/production-membres.png)

## Inscription et connexion client

- `/signup` crée un compte client classique. Il ne crée pas une adhésion.
- `/login` sert à se connecter avec les identifiants du compte.
- `/forgot-password` commence une récupération de mot de passe par e-mail.
- `/reset-password` sert à choisir un nouveau mot de passe à partir du lien reçu.

Ne saisissez vos identifiants que sur le domaine que vous avez vérifié. Ne transmettez pas votre mot de passe ou code reçu à un tiers.

**Capture 6.** Connexion client. Repère 1: adresse e-mail; repère 2: mot de passe. Le lien « Create an account » ouvre l’inscription client; cette connexion n’active pas l’adhésion membre.

![Connexion client](screenshots/public/production-connexion.png)

## Connexion administrateur

`/admin/login` est une page de connexion, pas une page d’inscription administrateur. Les comptes privilégiés sont créés ou autorisés selon les permissions du système. La page a répondu HTTP 200 durant le contrôle public, mais l’authentification et l’accès après connexion n’ont pas été testés.

**Capture 7.** Connexion administrateur. Le champ e-mail affiche un texte d’exemple (`admin@comipro.com`), pas un compte fourni ou vérifié. Repère 1: champ e-mail; aucun mot de passe ni secret n’est montré. Cette image ne permet pas de déduire des identifiants.

![Connexion administrateur](screenshots/public/production-admin-login.png)

# PARTIE 4 — Comptes clients et espace personnel

Les pages `/dashboard/*` sont privées. Le code vérifie d’abord l’utilisateur Supabase et son profil. Si vous n’êtes pas connecté, vous devez être redirigé vers la connexion. Si un problème de base empêche le chargement du profil, l’application doit échouer en mode fermé plutôt que vous accorder des droits.

## Créer un compte client

1. Ouvrez `/signup`.
2. Entrez votre nom, votre adresse e-mail et un mot de passe conforme aux consignes affichées.
3. Soumettez une seule fois.
4. Si une confirmation d’e-mail est exigée, ouvrez le message reçu et suivez le lien de confirmation.
5. Revenez au site et connectez-vous.

Le fournisseur d’e-mail et le paramètre de confirmation réel en production n’ont pas été testés. Un compte client est distinct d’un compte membre.

L’écran `/signup` est distinct de la connexion: utilisez le lien de création de compte affiché sous le formulaire de connexion ou ouvrez directement `/signup`. Vérifiez l’adresse e-mail avant l’envoi; un éventuel message de confirmation dépend de la configuration Auth en production, non testée ici.

## Se connecter, se déconnecter

1. Ouvrez `/login`.
2. Saisissez l’e-mail (ou identifiant prévu par l’écran) et le mot de passe.
3. Cliquez sur « Login » ou « Connexion ».
4. Après connexion, le menu de compte affiche le tableau de bord, selon les droits du profil.
5. Sur un appareil partagé, ouvrez le menu du compte et choisissez « Log out » / « Déconnexion ».

Si le site indique « Invalid login credentials », vérifiez la casse et le compte auquel vous vous êtes inscrit. Une demande d’adhésion n’est pas un mot de passe provisoire.

## Mot de passe oublié

1. Dans la page de connexion, ouvrez « Mot de passe oublié ? » ou `/forgot-password`.
2. Saisissez l’adresse e-mail exacte de votre compte.
3. Envoyez la demande une seule fois et attendez. Des demandes répétées rapprochées peuvent dépasser la limite d’e-mails du fournisseur.
4. Consultez la boîte de réception et les courriers indésirables.
5. Ouvrez le lien de réinitialisation dans le navigateur où vous souhaitez terminer l’action.
6. Saisissez et confirmez un nouveau mot de passe, puis choisissez « Update password ».
7. Vérifiez le message de succès ou d’erreur avant de revenir à la connexion.

Si le lien est expiré ou indique que la session d’authentification manque, revenez à la page de récupération et demandez un nouveau lien après le délai imposé. Ne partagez pas le lien de réinitialisation.

## Tableau de bord et sections

Le menu client répertorie les pages suivantes dans le code:

- **Overview** `/dashboard` : résumé et liens récents.
- **My profile** `/dashboard/profile` : informations de profil.
- **My orders** `/dashboard/orders` : liste et progression des commandes.
- **Messages** `/dashboard/messages` : conversations rattachées au compte.
- **Notifications** `/dashboard/notifications` : alertes enregistrées.
- **Saved Services** `/dashboard/saved` : services favoris.
- **Billing** `/dashboard/billing` : éléments de facturation.
- **Support Tickets** `/dashboard/support` : demandes au support.
- **Security** `/dashboard/security` et **Settings** `/dashboard/settings` : paramètres et sécurité.
- **My Services** `/dashboard/services` : services créés par le client dans la fonctionnalité prévue.

Ces pages existent dans l’application, mais leur contenu réel et chaque action de modification n’ont pas été testés avec un compte client dédié. Si une page ne charge pas, ne recommencez pas une action qui a déjà produit un numéro de commande.

## Suivre une commande

Depuis `/dashboard/orders`, choisissez la commande concernée et relevez sa référence. Vous pouvez aussi ouvrir `/track-order` et fournir les données demandées par le formulaire. Les statuts employés sont ceux listés dans la partie Commandes; ils incluent une revue, un devis, un examen du paiement, une planification, une exécution et une validation client.

Le code déclare ces états, mais la signification visible peut être simplifiée par l’interface. En cas de doute, demandez au support en donnant la référence, jamais un mot de passe ou les détails complets d’une carte bancaire.

# PARTIE 5 — Espace membres et opportunités

Le parcours membre est séparé du recrutement. L’entrée publique est `/recruitment`, l’inscription `/recruitment/register`, la connexion `/recruitment/login` et l’espace personnel `/recruitment/dashboard`.

## Demander l’adhésion

1. Ouvrez `/recruitment` puis choisissez « Demander une adhésion ».
2. Remplissez le nom complet, le nom d’utilisateur, la ville, le téléphone et l’e-mail.
3. Choisissez un nom d’utilisateur commençant par une lettre, suivi de lettres/chiffres/underscore; le code impose 3 à 30 caractères.
4. Choisissez un mot de passe d’au moins 12 caractères lorsque la création d’un nouveau compte est nécessaire.
5. Le numéro de membre est facultatif dans le formulaire. S’il existe et est déjà utilisé, le code permet de le laisser vide et de le faire attribuer lors de l’examen.
6. Soumettez une seule fois et gardez le reçu ou la référence affichée.
7. Confirmez l’adresse e-mail si le service Auth le demande.
8. Attendez l’examen du Super Admin. La demande reste en attente; la connexion seule ne vaut pas approbation.

Si l’adresse a déjà un compte, connectez-vous avec ce compte puis revenez au formulaire d’adhésion. N’utilisez pas un deuxième compte pour contourner cette règle.

**Capture 8.** Formulaire public d’adhésion. Repère 1: informations de profil; repère 2: numéro d’adhérent facultatif. Le bouton d’envoi se trouve plus bas dans le formulaire complet. Ne renvoyez pas la demande si un état d’attente ou une référence confirme déjà l’envoi.

![Formulaire d’adhésion](screenshots/public/production-adhesion.png)

## États d’adhésion

- `pending` : demande reçue, examen manuel en attente; fonctions membre indisponibles.
- `active` : demande approuvée; l’espace membre peut s’ouvrir si les autres contrôles sont satisfaits.
- `rejected` : demande refusée; le site conseille de contacter l’équipe si un réexamen est souhaité.
- `suspended` : accès membre suspendu; contactez l’équipe.

Le numéro doit être valide et unique pour l’activation; le code local exige aussi que l’e-mail soit confirmé pour approuver une demande. Ces contrôles doivent être confirmés dans la base de production par l’équipe responsable si un compte reste bloqué.

## Opportunités

L’interface et les APIs prévoient du contenu de type opportunité, annonce, produit et ressource, en français et en arabe. Les contenus peuvent être brouillon, publiés ou archivés, et visibles publiquement ou aux membres. L’audit n’a pas consulté une session membre ou la base de production; il n’est donc pas possible de confirmer quelles opportunités sont publiées aujourd’hui.

# PARTIE 6 — Parrainage et prospects

## Vocabulaire simple

- **Parrain** : membre qui partage son lien de recommandation.
- **Prospect** : personne qui remplit la fiche de contact à partir de ce lien.
- **Attribution** : association de la demande avec le lien du membre qui l’a partagée.

## Parcours décrit dans le code

{{diagram:referral}}

1. Le membre doit d’abord avoir le statut `active`.
2. Dans `/recruitment/dashboard`, le code crée une adresse de partage sous la forme `/recruitment/r/<slug>`.
3. Le membre utilise « Copier » ou « Partager ».
4. Le prospect ouvre ce lien et renseigne le formulaire: nom, téléphone, ville, pays, intérêt, langue et consentement; l’e-mail est facultatif.
5. Le serveur vérifie les données et rattache la demande au parrain selon le jeton/cookie de parcours prévu.
6. L’espace membre affiche le suivi des prospects et permet de gérer leur statut si l’écriture est autorisée.

Statuts de suivi présents dans le code: `new`, `contacted`, `follow_up`, `joined`, `not_interested`. Il n’est pas confirmé ici que la production a publié chaque formulaire ou que les notifications sont activées.

Si le lien indique une erreur, vérifiez qu’il est complet et qu’il a été copié par le membre actif. Ne modifiez pas manuellement la partie après `/r/`. Si le problème persiste, envoyez au support l’adresse de la page et l’heure, sans données sensibles du prospect.

# PARTIE 7 — Tableau de bord Administrateur

## Accès

1. Ouvrez `/admin/login`.
2. Connectez-vous avec le compte administrateur fourni par l’organisation.
3. Le serveur vérifie profil, état du compte et permissions. Un rôle sans `platform.manage` ne reçoit pas automatiquement le panneau général.
4. Si vous avez un accès spécialisé au recrutement, le système peut vous diriger vers `/admin/recruitment` plutôt que le panneau général.

Ne créez pas vous-même un compte administrateur public: la page d’admin n’offre pas d’inscription publique.

## Modules présents dans le panneau général

Le menu local `AdminShell` liste les entrées suivantes. Les pages privées n’ont pas été ouvertes dans cette session; les instructions ci-dessous indiquent le rôle prévu des modules sans affirmer que leurs opérations ont été essayées en production.

| Module | Route | Usage prévu | Garde/limite |
|---|---|---|---|
| Vue d’ensemble | `/admin` | Indicateurs et raccourcis | Admin avec accès de plateforme |
| Orders | `/admin/orders` | Rechercher/traiter les commandes | Permission `orders.manage` / accès de plateforme |
| Customers / CRM | `/admin/customers` | Consulter la fiche client | `customers.read` |
| Messages / Inbox | `/admin/messages` | Consulter les conversations | `messages.manage` |
| Services | `/admin/services` | Gérer les offres de service | `services.manage` |
| Users | `/admin/users` | Comptes, blocage et permissions visibles par rôle | `accounts.manage`; actions privilégiées protégées |
| Recruitment | `/admin/recruitment` | Sous-pages recrutement, adhésions, prospects, analyses, contenu, historique, e-mails selon grants | Permissions séparées |
| Membership approvals | `/admin/memberships` | Examiner les demandes d’adhésion et activer/refuser | Réservé au `super_admin` par le guard de page |
| Candidatures | `/admin/recruitment/applications` | Examiner les dossiers professionnels | `recruitment.read`; écriture conditionnelle |
| Support | `/admin/support` | Traiter les tickets | `messages.manage` |
| Notifications | `/admin/notifications` | Consulter/gérer les notifications | `notifications.manage` |
| Email logs | `/admin/email-logs` | Vérifier les tentatives d’e-mail | `email.manage`; statut du fournisseur distinct de livraison finale |
| Uploads | `/admin/uploads` | Voir les fichiers enregistrés | `uploads.manage` |
| Analytics | `/admin/analytics` | Indicateurs et rapports | `analytics.read` |

## Examiner une candidature professionnelle

1. Ouvrez **Recruitment** puis l’onglet **Candidatures publiques** ou utilisez la route directe si votre autorisation le permet.
2. Recherchez par nom, e-mail, téléphone ou ville; utilisez les filtres de statut/domaine/date visibles.
3. Ouvrez une ligne pour consulter les renseignements fournis et l’historique.
4. Modifiez le statut ou ajoutez des notes seulement si votre permission l’autorise.
5. Enregistrez et vérifiez que la ligne affiche le nouveau statut.

Les formulaires contiennent des données personnelles. Ne copiez pas un CV, un e-mail ou un numéro vers une note publique ou un canal non autorisé.

## Gérer une commande ou un service

1. Ouvrez Orders ou Services.
2. Recherchez la référence ou le nom concerné et vérifiez la fiche avant toute modification.
3. Choisissez uniquement une transition permise par le processus. Ex.: une commande envoyée peut passer en examen ou demander des renseignements; un paiement peut être en vérification avant approbation.
4. Enregistrez, puis vérifiez le statut et l’historique visibles.
5. Si le statut est refusé ou qu’un conflit apparaît, rechargez la page et relisez l’état courant; ne tentez pas de contourner la transition.

Les états précis sont listés en partie 11. Les changements admin ne sont pas autorisés ici en environnement de production pendant cet audit.

## Messages, tickets, notifications et fichiers

Les pages correspondantes existent dans le panneau. Avant de télécharger ou partager un fichier, vérifiez que le client/dossier est le bon et que le rôle a les droits nécessaires. Une réponse enregistrée en base n’atteste pas nécessairement qu’un e-mail a été livré. Les pages privées et contenus n’ont pas été inspectés avec un compte d’essai.

# PARTIE 8 — Super administrateur

Le Super Admin est le rôle global le plus puissant reconnu dans le code, mais cela ne signifie pas que chaque action est sans contrôle. Des RPC SQL valident les permissions, états attendus et invariants; certaines actions requièrent une adresse confirmée et un numéro d’adhérent valide.

## Approuver une adhésion

1. Connectez-vous avec le compte Super Admin autorisé.
2. Dans l’administration, ouvrez **Membership approvals** ou `/admin/memberships`.
3. Recherchez une demande `pending`; la création d’un compte client ordinaire ne se trouve pas dans cette liste.
4. Ouvrez **Vérification / motif de décision**.
5. Confirmez la vérification manuelle de l’adhésion et vérifiez l’adresse e-mail confirmée.
6. Saisissez un numéro d’adhérent valide et unique. Un numéro déjà attribué doit être remplacé par un numéro officiel libre.
7. Choisissez le statut approprié (actif ou refusé selon l’interface), ajoutez un motif utile et proportionné.
8. Enregistrez. Si une validation échoue, lisez l’erreur: adresse non confirmée, numéro manquant, format invalide ou doublon sont des causes prévues.
9. Recherchez à nouveau le compte et confirmez le statut final.

Le code restreint explicitement `/admin/memberships` au rôle `super_admin`. L’approbation et l’envoi d’un e-mail n’ont pas été exécutés sur une vraie demande pendant l’audit.

## Permissions et principe du moindre privilège

Le principe du moindre privilège signifie que chaque personne reçoit seulement les accès nécessaires à son travail. Le formulaire d’autorisations du code sépare la lecture et l’écriture des parcours « Carrières » et « Membres ». L’accès historique global couvre les deux parcours: le panneau avertit l’administrateur de le retirer s’il souhaite déléguer une seule partie.

1. Vérifiez le compte cible et son rôle avant tout changement.
2. Donnez d’abord une permission de lecture si la personne doit seulement consulter.
3. N’activez l’écriture que pour les responsabilités qui l’exigent.
4. Évitez le droit `platform.manage` pour une tâche limitée à l’examen des candidatures.
5. Confirmez le changement et rouvrez le compte pour vérifier les droits appliqués.

Le Super Admin garde les fonctions de gestion des accès prévues par le code. Certaines autorisations de système/portail sont explicitement propriétaires.

# PARTIE 9 — Gestion des utilisateurs et rôles

## Création et statut

Les comptes ordinaires viennent du formulaire d’inscription Auth. Le profil associé reçoit le rôle de base `client`. Le statut `blocked` peut empêcher l’accès. Le recrutement professionnel utilise une ligne candidature distincte. L’adhésion utilise une ligne dans `recruitment_members`. Ces objets ne doivent pas être confondus.

## Erreurs d’accès fréquentes

- **Accès refusé au tableau admin** : compte sans `platform.manage`, compte bloqué ou mauvais rôle.
- **Impossible d’approuver un membre** : l’écran n’est disponible qu’au Super Admin; vérifier numéro unique et e-mail confirmé.
- **Membre redirigé vers l’espace client** : adhésion absente, en attente, refusée ou suspendue.
- **Responsable recrutement sans accès global** : résultat attendu; son périmètre est limité aux autorisations accordées.

Une fonction de suppression générale de compte n’a pas été confirmée dans les pages inspectées. Pour une demande de rectification/suppression, utilisez le contact et la page de confidentialité correspondante, sans promettre de délai qui n’est pas publié.

# PARTIE 10 — Messages, notifications et e-mails

## Messages et notifications

Le client dispose des pages `/dashboard/messages` et `/dashboard/notifications`; l’administration possède `/admin/messages` et `/admin/notifications`. Les handlers API exigent un compte et contrôlent l’accès aux conversations. Les données et compteurs réels n’ont pas été vérifiés.

1. Ouvrez Messages depuis votre tableau de bord.
2. Choisissez la conversation liée à la demande concernée.
3. Envoyez une réponse factuelle sans partager de données de paiement sensibles.
4. Vérifiez que le message apparaît dans l’historique.
5. Consultez Notifications pour les mises à jour système.

La présence d’un message enregistré n’est pas une preuve que l’autre personne l’a lu. Un badge non lu est un indicateur d’état, pas une confirmation de livraison d’e-mail.

## Cycle d’un e-mail

{{diagram:email}}

- **En attente** : un travail est dans la file, pas encore confirmé par le fournisseur.
- **Accepté par le fournisseur** : Resend a accepté la demande d’envoi; cela ne prouve pas l’arrivée dans la boîte de réception.
- **Livré / événement fournisseur** : état plus avancé uniquement si le webhook et le domaine sont configurés et si l’événement a été reçu.
- **Échec / nouvelle tentative** : l’équipe technique doit examiner les journaux; ne pas demander à l’utilisateur de transmettre une clé API.

Dans le panneau, ouvrez Email logs si vous avez l’autorisation. Notez la référence et l’état de livraison. Si un courriel de confirmation manque, vérifiez les indésirables, l’orthographe de l’e-mail et demandez au support une nouvelle tentative contrôlée. Les limites du fournisseur peuvent empêcher une répétition immédiate.

# PARTIE 11 — Services, commandes et documents

## Envoyer une commande

1. Parcourez `/services` sans connexion.
2. Sélectionnez un service, lisez les conditions et la disponibilité.
3. Appuyez sur le bouton de commande.
4. Connectez-vous ou créez un compte si le site le demande. La connexion est requise au moment d’envoyer, pas pour parcourir les offres.
5. Renseignez le pays si le service est sur site, la ville et une description utile du projet. L’API exige au moins 10 caractères.
6. Choisissez le mode de paiement affiché: espèces ou virement. Le choix ne transfère pas d’argent.
7. Vérifiez le résumé et soumettez une fois.
8. Attendez une confirmation et notez la référence commençant par `CMP-`.
9. Suivez la demande dans `/dashboard/orders` ou le formulaire `/track-order`.

{{diagram:customer-journey}}
{{diagram:order}}

Le backend vérifie que le service existe, qu’il est commandable et que le pays sélectionné fait partie des pays autorisés pour une prestation hors ligne. Les services de type location ne sont pas créés par ce handler de commande. Les instructions de paiement spécifiques et les preuves de virement doivent être suivies uniquement si elles apparaissent dans la commande réelle.

## États de commande présents dans le code

| État | Signification simplifiée |
|---|---|
| `draft` | Brouillon |
| `submitted` | Demande envoyée |
| `under_review` | En examen |
| `information_required` | Informations supplémentaires demandées |
| `quote_prepared` | Devis préparé |
| `quote_sent` | Devis envoyé |
| `quote_accepted` | Devis accepté |
| `quote_rejected` | Devis refusé |
| `awaiting_payment` | Paiement attendu |
| `payment_under_review` | Paiement en vérification |
| `payment_approved` | Paiement approuvé dans le workflow |
| `payment_rejected` | Paiement refusé dans le workflow |
| `scheduled` | Intervention planifiée |
| `in_progress` | Travail en cours |
| `client_review` | En attente d’examen client |
| `revision_requested` | Révision demandée |
| `completed` | Terminé |
| `cancelled` | Annulé |
| `refunded` | Remboursé dans le workflow |

Ces états techniques proviennent de `src/lib/orders/status.ts`. Ils sont plus détaillés que la liste simplifiée de certains anciens documents; le statut visible sur la commande est celui à suivre. Les états `refunded`/paiement ne sont pas preuve d’un mouvement bancaire sans confirmation externe.

## Documents et fichiers

Des routes de gestion de fichiers et de contenu existent. Avant de téléverser, utilisez seulement les formats et limites annoncés par le formulaire. Ne téléversez pas de mot de passe, document d’identité non demandé ou fichier contenant des données d’autres personnes. Aucun upload n’a été testé.

# PARTIE 12 — Sécurité et bonnes pratiques

- Utilisez un mot de passe unique et gardez-le privé.
- Ne transmettez jamais mot de passe, code reçu par e-mail, lien de récupération, clé API ou clé secrète à quelqu’un se présentant comme support.
- Sur un appareil partagé, déconnectez-vous et fermez la session du navigateur.
- Vérifiez l’adresse `comipro-best-version.vercel.app` avant de saisir vos identifiants; le domaine `comipro.ma` n’a pas été validé dans cet audit.
- N’envoyez que les renseignements nécessaires dans les formulaires et évitez les données sensibles dans les messages.
- Avant d’enregistrer un changement administratif, vérifiez le compte, la référence et le statut attendu.
- Ne partagez les données d’un candidat, d’un client ou d’un prospect qu’avec les personnes autorisées.
- Si vous voyez une page inhabituelle, ouvrez le site depuis une adresse connue au lieu de suivre un lien reçu par message.

# PARTIE 13 — Résolution des problèmes

| Symptôme | Causes possibles | Étapes sûres |
|---|---|---|
| « Invalid login credentials » | E-mail/identifiant incorrect, mauvais mot de passe, compte créé avec une autre adresse | Vérifiez l’adresse, essayez `/forgot-password`, ne créez pas de multiples comptes pour la même adhésion. |
| « Failed to fetch » ou page qui ne répond pas | Connexion réseau, service temporairement indisponible, navigateur bloquant la requête | Rechargez une fois, vérifiez le réseau, essayez un navigateur récent. Notez l’heure et la route si l’erreur persiste. |
| E-mail de réinitialisation absent | Indésirables, e-mail incorrect, délai ou limite de débit du fournisseur, configuration d’envoi | Vérifiez l’adresse et les indésirables; attendez avant une nouvelle demande; contactez le support sans envoyer de clé. |
| Lien de reset « Auth session missing » | Lien expiré, ouvert dans une session différente, jeton déjà utilisé | Demandez un nouveau lien et terminez dans le navigateur où le lien s’ouvre. |
| Inscription membre dit « action impossible » | Session Auth, doublon, limitation de débit, service ou base indisponible | Vérifiez si le compte existe déjà et connectez-vous à celui-ci; attendez un peu puis réessayez une fois. Ne soumettez pas de nouveau si vous avez déjà un reçu. |
| Aucune demande dans Approbations des adhésions | Compte client ordinaire, formulaire membre non envoyé, demande filtrée ou erreur de chargement | Vérifiez que le demandeur a envoyé `/recruitment/register` (pas seulement `/signup`), que le statut est pending et recherchez sans filtre. |
| Impossible d’activer une adhésion | Compte e-mail non confirmé, numéro absent, invalide ou déjà utilisé, rôle autre que Super Admin | Confirmez l’adresse, attribuez un numéro officiel unique, vérifiez le rôle et relisez l’erreur exacte. |
| Candidature absente de la liste d’adhésions | Parcours différent | Les candidatures sont dans Recruitment/Candidatures; les demandes d’adhésion sont dans Membership approvals. |
| Commande absente | Formulaire non envoyé ou refusé, session expirée, service indisponible | Cherchez d’abord dans les commandes avec la référence; vérifiez l’e-mail de confirmation; ne double-cliquez pas. Contactez le support avec la référence ou l’heure. |
| Pays indisponible | Prestation hors ligne non offerte dans cette zone | Vérifiez la fiche et les pays disponibles; contactez l’équipe avant de soumettre. |
| Notification ou message absent | Mauvais compte, filtre, réseau, erreur d’enregistrement | Actualisez la liste, vérifiez le compte et la demande liée; signalez la date et le titre. |
| Fichier ne se téléverse pas | Taille/type non pris en charge, réseau, autorisation | Relisez les limites affichées, essayez un fichier autorisé, ne partagez pas de lien externe non sécurisé. |
| Page admin inaccessible | Rôle ou permission insuffisante, compte bloqué, session expirée | Connectez-vous par `/admin/login`; demandez au Super Admin de vérifier le rôle; ne tentez pas de contourner la protection. |
| Page mobile semble vide/partiellement chargée | Animation d’apparition, réseau lent, script bloqué | Attendez quelques secondes, actualisez une fois, désactivez temporairement les extensions qui bloquent les scripts. |
| Lien de parrainage cassé | URL tronquée, membre non actif, slug incorrect | Copiez de nouveau le lien depuis l’espace membre et ouvrez-le en entier. |

## Signaler un problème utilement

Envoyez le nom de la page ou son adresse, l’heure approximative, l’appareil/navigateur, les étapes déjà suivies et le texte exact de l’erreur. Masquez les e-mails et numéros d’autres personnes dans une capture. N’envoyez ni mot de passe ni code temporaire.

# PARTIE 14 — Glossaire, index et listes de contrôle

## Glossaire

- **API** : partie du site qui reçoit une demande et échange avec la base; ce n’est généralement pas une page à ouvrir.
- **Base de données** : endroit où sont enregistrés les comptes, commandes et autres informations.
- **Candidature** : dossier envoyé pour proposer un profil professionnel à COMIPRO.
- **Client** : compte standard utilisé pour les services et commandes.
- **Espace membre** : fonctions accessibles après demande et activation d’adhésion.
- **Membre en attente** : demande reçue, mais pas encore activée.
- **Parrainage** : recommandation suivie au moyen d’un lien associé à un membre.
- **Permission** : droit d’effectuer une action dans une partie du panneau.
- **Prospect** : contact qui a rempli une demande depuis un lien de parrainage.
- **RLS** : règles de la base qui limitent quelles lignes un compte peut lire ou modifier; le détail production n’a pas été vérifié.
- **Session** : état de connexion conservé dans le navigateur.
- **Super Admin** : rôle privilégié prévu pour les décisions globales, notamment approbation membre dans le code.
- **Webhook** : notification automatisée envoyée par un fournisseur à COMIPRO quand un événement survient.

## Index par tâches

- Adhésion: `/recruitment` → `/recruitment/register` → statut via espace membre.
- Administration des adhésions: `/admin/memberships` (Super Admin uniquement).
- Commande: `/services` → fiche → commande → `/dashboard/orders`.
- Connexion client: `/login`.
- Candidature professionnelle: `/recrutement`.
- Contact: `/contact`.
- Mot de passe perdu: `/forgot-password`.
- Parrainage: `/recruitment/dashboard` (membre actif).
- Réinitialiser: `/reset-password` depuis le lien reçu.
- Suivi public: `/track-order`.

## Liste de contrôle par profil

**Visiteur** : vérifier le domaine; choisir le bon parcours; lire les modalités; ne saisir que les données demandées.

**Client** : confirmer l’e-mail si requis; garder la référence de commande; vérifier le statut; se déconnecter sur appareil partagé.

**Membre** : attendre l’approbation; confirmer l’e-mail; n’utiliser le lien de parrainage qu’après activation; traiter les informations de prospects de façon confidentielle.

**Responsable recrutement** : consulter seulement les dossiers nécessaires; modifier uniquement si l’autorisation d’écriture existe; ne pas demander les droits globaux pour un travail spécialisé.

**Administrateur** : vérifier chaque changement; respecter les permissions explicites; ne pas confondre recrutement et adhésions; confirmer le résultat après enregistrement.

**Super Admin** : vérifier identité, e-mail et numéro unique avant activation; appliquer le moindre privilège; ne pas partager les données ni secrets; documenter les décisions conformément aux règles de l’organisation.
