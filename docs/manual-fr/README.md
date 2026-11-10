# Manuel utilisateur COMIPRO

Cette documentation décrit le code du dépôt et les pages publiques observées sur le site de production le 29 octobre 2026. Elle ne prétend pas que les intégrations ou les pages privées ont été testées en production.

## Fichiers

- `content/manuel-comipro-fr.md` : source complète et modifiable du manuel.
- `audit/routes-inventory.md` : inventaire des pages et routes API repérées dans `src/app`.
- `audit/roles-and-permissions.md` : matrice des rôles d’après les gardes et autorisations du code.
- `audit/feature-status.md` : état constaté ou non vérifié des fonctions.
- `audit/workflow-inventory.md` : procédures et workflows confirmés dans le dépôt.
- `audit/rapport-final.md` : périmètre, résultats et limites de l’audit.
- `diagrams/README.md` : inventaire des schémas inclus et leur source de vérité.
- `screenshots/public/` : captures en lecture seule de pages publiques de production, sans données personnelles saisies.
- `scripts/generate-manual.py` : génération du PDF à partir du Markdown avec ReportLab.
- `output/MANUEL_COMPLET_COMIPRO_FR.pdf` : manuel final.

Les captures intégrées au PDF sont annotées par des repères numérotés et de petites flèches; leur légende française est placée sous chaque image. Les pages privées sont décrites à partir du code seulement, sans tenter de contourner l’authentification.

## Régénérer le PDF

Depuis la racine du dépôt, avec le Python fourni dans l’environnement Codex :

```powershell
& "$env:USERPROFILE\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe" docs/manual-fr/scripts/generate-manual.py
```

Le script lit les images relatives au dossier `docs/manual-fr`, construit un PDF A4 paginé, puis écrit le résultat dans `docs/manual-fr/output/`.

## Limites de l’audit

Les pages `/dashboard`, `/recruitment/dashboard` et `/admin/*` exigent une session authentifiée. Aucun compte de test dédié ni accès privé n’a été utilisé pour cet audit. Les permissions sont décrites à partir du code source, des migrations présentes dans le dépôt et des routes; l’état réel de la base de production n’a pas été lu. Les anciennes captures locales contenant des clients ou candidats identifiables ont été exclues. La page d’accueil et les autres routes citées ont répondu en HTTP 200 au contrôle public du 29 octobre 2026. Cela ne prouve pas qu’une action nécessitant une base de données, un fournisseur de courrier ou un compte fonctionne de bout en bout.

Le domaine configuré dans le brief est `comipro.ma`; il n’a pas été vérifié dans cette session. Le site public effectivement contrôlé était `https://comipro-best-version.vercel.app`.
