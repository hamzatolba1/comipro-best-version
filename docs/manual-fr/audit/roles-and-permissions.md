# Rôles et autorisations vérifiés dans le code

Sources principales: `src/lib/auth/roles.ts`, `src/lib/auth/permissions.ts`, `src/lib/auth/server.ts`, les layouts `src/app/admin/**/layout.tsx`, `src/components/admin/admin-shell.tsx`, les handlers API et les migrations de recrutement/opportunités. Cette matrice décrit le code local du dépôt. Le schéma et les données réels de production n’ont pas été interrogés pendant cet audit.

## Rôles globaux

- `client` : rôle Auth de base créé pour un compte ordinaire. Peut utiliser les pages client authentifiées; n’est pas membre automatiquement.
- `recruitment_manager` : rôle spécialisé. Peut consulter le recrutement si l’autorisation existe; l’écriture dépend de `recruitment_can_update`. Ce rôle ne donne pas l’administration générale.
- `admin` : rôle d’administration avec droits conditionnés par les permissions attribuées par la base. Le code exige généralement `platform.manage` pour entrer dans le panneau général.
- `super_admin` : rôle privilégié; `hasPermission` lui accorde toutes les permissions de l’application et le contrôle des approbations d’adhésion. Les changements de rôle et certaines fonctions restent régis par des protections serveur/SQL.
- `membre` n’est pas une valeur du rôle global dans `userRoles`. L’adhésion se trouve dans `recruitment_members` et possède son propre état: `pending`, `active`, `rejected`, `suspended`.

## Matrice simplifiée

| Fonction | Visiteur | Client connecté | Membre en attente | Membre actif | Responsable recrutement | Admin | Super Admin |
|---|---|---|---|---|---|---|---|
| Parcourir les pages publiques | Oui | Oui | Oui | Oui | Oui | Oui | Oui |
| Créer un compte client | Oui | Déjà connecté | Selon compte existant | Selon compte existant | Selon compte existant | Selon compte existant | Selon compte existant |
| Passer une commande | Non; connexion exigée | Oui, compte non bloqué | Oui en tant que client, si connecté et non bloqué | Oui en tant que client | Oui comme client si compte non bloqué | Oui comme client si compte non bloqué | Oui comme client si compte non bloqué |
| Voir ses propres pages client | Non | Oui | Oui en tant que client | Oui en tant que client | Oui selon session | Oui selon session | Oui selon session |
| Ouvrir les fonctions de parrainage | Non | Non | Non | Oui | Non automatiquement | Selon statut d’adhésion | Selon statut d’adhésion |
| Voir les candidatures professionnelles | Non | Non | Non | Non | Oui si `recruitment.read` | Selon permission | Oui |
| Modifier les candidatures professionnelles | Non | Non | Non | Non | Seulement si autorisation d’écriture | Selon permission/accès de plateforme | Oui |
| Lire les adhésions membres | Non | Non | Non | Non | Selon capacité `members.read` | Selon permission `members.read` | Oui |
| Activer/refuser une adhésion | Non | Non | Non | Non | Non par défaut | Le panneau `/admin/memberships` redirige les rôles autres que Super Admin | Oui, sous réserve de numéro valide, adresse confirmée et contrôles métier |
| Accéder à l’administration générale | Non | Non | Non | Non | Non; redirection dédiée | Seulement avec `platform.manage` | Oui |
| Attribuer des permissions d’administration | Non | Non | Non | Non | Non | Le RPC/route exige les contrôles définis; le Super Admin conserve les droits de gestion système | Oui, selon les gardes spécifiques |

**À retenir :** un compte client créé par `/signup` n’est pas une demande d’adhésion. Une adhésion en attente ne débloque pas l’espace membre. L’accès au recrutement professionnel ne confère pas automatiquement des droits d’administration.

## Permissions nommées

Le code reconnaît: `platform.manage`, `overview.read`, `orders.manage`, `customers.read`, `messages.manage`, `services.manage`, `accounts.manage`, `recruitment.read`, `recruitment.update`, `members.read`, `members.update`, `opportunities.manage`, `portal.settings.manage`, `email.manage`, `notifications.manage`, `uploads.manage`, `analytics.read`, `audit.read`, `system.read`.

Les permissions sensibles `portal.settings.manage` et `system.read` ne sont pas héritées du simple droit général historique par les admins ordinaires. Les permissions effectives d’un admin sont lues depuis le RPC `my_permissions`; une erreur de chargement bloque l’accès au lieu d’accorder implicitement les droits.

## Connexion et sessions

Le serveur vérifie l’utilisateur via Supabase Auth, puis lit son profil et son état `blocked`. Les pages protégées redirigent vers la connexion ou le tableau de bord selon le rôle. La disponibilité réelle des fournisseurs OAuth ou du courrier n’a pas été vérifiée par une connexion de test.
