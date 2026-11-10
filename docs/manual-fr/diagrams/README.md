# Schémas du manuel

Les schémas sont dessinés par le générateur ReportLab dans `scripts/generate-manual.py`, à partir des marqueurs `{{diagram:...}}` de la source Markdown. Ils ne dépendent pas d’images externes.

- `site-map` : pages publiques, services et espaces privés.
- `roles` : rôle global, statut d’adhésion et limites d’accès.
- `recruitment` : candidature professionnelle distincte de l’adhésion.
- `membership` : demande, contrôle Super Admin et activation.
- `referral` : lien membre, prospect, attribution et suivi.
- `customer-journey` : découverte du service jusqu’au suivi de commande.
- `order` : traitement d’une commande selon les transitions de statut du code.
- `email` : file d’attente, fournisseur, webhook et preuve de livraison.

Les flèches indiquent l’ordre de traitement décrit par le dépôt. Elles ne certifient pas que les intégrations correspondantes ont été activées sur la base de production.
