# État des fonctionnalités

Évaluation prudente au 29 octobre 2026, basée sur les sources locales, migrations disponibles et contrôles publics en lecture seule. « Implémenté dans le code » ne signifie pas que l’intégration de production a été validée de bout en bout.

| Fonction | État | Élément vérifié / limite |
|---|---|---|
| Pages publiques principales | Vérifiée en lecture seule | Les pages publiques essentielles et routes de formulaire ont répondu HTTP 200 sur le domaine Vercel. |
| Domaine `comipro.ma` | Impossible à vérifier | Le brief le cite, mais seule l’URL Vercel a été inspectée. |
| Navigation mobile/desktop | Partiellement vérifiée | La production possède un menu principal et menu mobile; le lien Membres n’apparaît pas dans le menu primaire observé en production. Il existe le bouton d’accueil, un lien depuis la page carrières et un lien en pied de page. Une amélioration locale n’est pas publiée. |
| Accueil | Opérationnel avec remarque visuelle | Après 7 secondes, le contenu public et CTA sont visibles. Lors d’une capture trop rapide, certains contenus animés n’étaient pas encore apparus. |
| Catalogue services | Page servie, données partiellement vérifiables | Page publique /services existe et le code comporte catalogue statique et chargement dynamique; disponibilité/stock/prix réels à confirmer dans la base. |
| Demande de commande | Implémentée dans le code | POST exige une connexion, compte non bloqué, service disponible, description de 10 caractères minimum; hors ligne vérifie le pays autorisé. Intégration en production non soumise pour éviter d’écrire des données réelles. |
| États de commande | Implémentés | 19 états et transitions autorisées se trouvent dans `src/lib/orders/status.ts`. Les libellés opérationnels peuvent dépendre du code d’interface. |
| Auth client | Implémentée; parcours non soumis | Login, signup, récupération et réinitialisation existent. Aucun compte test créé ni e-mail déclenché pendant l’audit. |
| Tableau de bord client | Implémenté; non authentifié | Pages pour commandes, profil, messages, notifications, favoris, facturation, support et sécurité. Données privées non inspectées. |
| Recrutement public | Page et formulaire servis | Formulaire public séparé du parcours membre. Le dépôt indique qu’une candidature spontanée n’est pas nécessairement un poste ouvert. Soumission de test non effectuée en production. |
| Admin recrutement/candidatures | Implémenté derrière permission | Listes, filtres, suivi, historiques et écriture selon permissions. Non testé avec compte autorisé dans cette session. |
| Demande d’adhésion avec approbation | Implémentée dans le code/migrations | L’inscription crée un compte et une ligne membre en attente. Activation exige Super Admin, numéro de membre valide et unique, adresse e-mail confirmée selon les fonctions SQL locales. La base production n’a pas été interrogée ici. |
| Page Approbations d’adhésion | Protégée par code | `/admin/memberships` exige un profil `super_admin`; les autres rôles sont redirigés. Test privé non réalisé. |
| Espace membre et parrainage | Implémenté dans le code, intégration non vérifiée | Membre actif requis; le code construit un lien `/recruitment/r/[slug]` et capture des prospects. Aucun prospect ou lien réel utilisé. |
| Gestion de contenu Opportunités | Partiellement vérifiée | Schémas pour opportunités/annonces/produits/ressources, langues AR/FR et visibilités existent; édition nécessite permission. Publication effective en production non confirmée. |
| Messages clients | Implémentés dans le code | API/page, lecture et écritures protégées, modèle de conversation. Temps réel et accès aux fichiers n’ont pas été validés avec comptes de test. |
| Notifications | Implémentées dans le code | Table et vues clients/admin. Notification de bout en bout non déclenchée lors de l’audit. |
| E-mails transactionnels | Partiels / dépendants de configuration | Code d’outbox et intégration Resend/webhook. L’e-mail « accepté par fournisseur » ne prouve pas la livraison à la boîte de réception. Variables et domaine d’envoi actifs non vérifiés dans les réglages privés. |
| Uploads protégés | Présents dans le code | Gestion administrateur et stockage Supabase supposés par sources; aucun fichier privé soumis/téléchargé. Permissions et ACL en production non testées. |
| Paiements | Partiellement implémentés | Choix cash/virement et états de contrôle de preuve dans le flux. Aucune passerelle bancaire ni transaction réelle testée; ne pas présenter le site comme processeur de paiement vérifié. |
| Analyses | Page/queries présentes | Dashboard existe; chiffres réels et exactitude des agrégats exigent une session et données de production qui n’ont pas été consultées. |
| Administration Super Admin | Contrôles présents dans le code | Rôle et permissions vérifiés localement; écran réel protégé non ouvert pendant cette session. |
| OAuth Google/Apple | Impossible à vérifier | Les identifiants et fournisseurs actifs sont propres à l’environnement; pas de tentative d’authentification. |
| RLS / schéma DB production | Impossible à vérifier | Migrations et `supabase_schema.sql` inspectés localement; version réellement appliquée dans Supabase non consultée. |
| Suppression de compte, factures PDF et détails des contrats | Inconnu/partiel | Le brief le demande; ne pas supposer une fonction d’auto-suppression ou une génération de facture sans confirmation par écran autorisé. |

## Risques de confusion dans l’interface

1. Le domaine public `comipro.ma` n’a pas été confirmé; l’URL publique réellement vérifiée est l’URL Vercel.
2. Le terme « recrutement » peut désigner le formulaire Carrières ou la gestion des demandes membres selon le contexte. Les routes sont différentes: `/recrutement` (carrières) et `/recruitment` (membres).
3. Le menu de production observé n’expose pas le lien Membres de la même façon que la version locale actuelle. Le présent manuel décrit le comportement de production observé.
4. Les actions authentifiées et la base n’ont pas été testées: un statut HTTP 200 seul ne valide pas les écritures, droits ou e-mails.
