# GRC Pilot — Gestion des risques & conformité

Application web MVP de **Gouvernance, Risques et Conformité (GRC)** en français.

Elle couvre le socle d'un dispositif GRC :

- **Registre des risques** : création, évaluation probabilité × impact, criticité, statut, propriétaire, échéance de revue
- **Matrice des risques 5 × 5** et tableau de bord consolidé
- **Plans d'action** : actions correctives / préventives, responsables, échéances, avancement, statut
- **Contrôles** : mesures de maîtrise rattachées aux risques
- **Conformité** : référentiels (RGPD, ISO/IEC 27001), exigences, évaluation, preuves et rattachement aux risques
- **Multi-entités** : sièges, agences et filiales isolés par périmètre, avec bascule d'entité active
- **Import Excel** du registre des risques et **exports PDF** (risques, actions, conformité)
- **Journal d'audit** : traçabilité des créations, modifications, suppressions, imports, évaluations et connexions
- **Échéances & alertes** : actions en retard, revues de risques et écarts de conformité à traiter
- **Permissions fines par rôle** : matrice configurable depuis l'application
- **Authentification** avec sessions en base et rôles (Administrateur, Risk Manager, Auditeur, Analyste)

## Stack technique

| Élément | Choix |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Actions) |
| Langage | TypeScript |
| UI | React 19 + Tailwind CSS v4 |
| Base de données | SQLite |
| ORM | Prisma 6 |
| Authentification | Sessions maison en base + cookie `grc_session`, mots de passe hachés avec bcryptjs |
| Import / export | `xlsx` (Excel) et `pdfkit` (PDF) |

## Démarrage rapide

```bash
# 1. Installer les dépendances
npm install

# 2. Créer la base, générer le client Prisma et injecter les données de démo
npm run setup

# 3. Lancer le serveur de développement
npm run dev
```

Ouvrir ensuite <http://localhost:3000> — vous serez redirigé vers la page de connexion.

> La base SQLite est créée dans `prisma/dev.db`. La variable `DATABASE_URL` est lue depuis `.env` (`file:./dev.db`).

## Comptes de démonstration

| Rôle | Email | Mot de passe | Entité de rattachement |
| --- | --- | --- | --- |
| Administrateur | `admin@demo-grc.local` | `Admin@2026!` | Siège — Abidjan |
| Risk Manager | `responsable@demo-grc.local` | `Responsable@2026!` | Siège — Abidjan |
| Auditeur | `auditeur@demo-grc.local` | `Auditeur@2026!` | Siège — Abidjan |
| Analyste | `analyste@demo-grc.local` | `Analyste@2026!` | Agence — Dakar |

Les boutons de connexion rapide sur l'écran de login pré-remplissent les identifiants.

## Entités et périmètre de données

Les données (risques, actions, évaluations de conformité, journal d'audit) sont rattachées à une **entité**. L'entité active est mémorisée dans le cookie `grc_entity` et rappelée dans la barre latérale.

- Les comptes **Administrateur** et les rôles disposant de `entity.manage` peuvent basculer d'une entité à l'autre depuis le sélecteur de la barre latérale.
- Les autres utilisateurs sont limités à l'entité de leur compte.
- Les pages et Server Actions revérifient systématiquement l'entité active et les permissions côté serveur.

## Rôles et permissions

Les permissions par défaut sont définies dans `src/lib/permissions.ts`. Elles sont persistées dans la table `RolePermission` et modifiables depuis **Paramètres → Permissions par rôle**.

| Permission | Admin | Risk Manager | Auditeur | Analyste |
| --- | :-: | :-: | :-: | :-: |
| Consulter les risques | ✓ | ✓ | ✓ | ✓ |
| Créer / modifier / supprimer un risque | ✓ | ✓ | — | Créer |
| Consulter les actions | ✓ | ✓ | ✓ | ✓ |
| Créer et mettre à jour les actions | ✓ | ✓ | — | ✓ |
| Consulter la conformité | ✓ | ✓ | ✓ | ✓ |
| Évaluer les exigences | ✓ | ✓ | ✓ | — |
| Consulter le journal d'audit | ✓ | ✓ | ✓ | — |
| Gérer les entités | ✓ | — | — | — |
| Gérer les utilisateurs | ✓ | — | — | — |
| Gérer les permissions | ✓ | — | — | — |
| Importer des données | ✓ | ✓ | — | — |
| Exporter des données | ✓ | ✓ | ✓ | ✓ |

Un accès non autorisé redirige vers le tableau de bord avec un bandeau explicite (`?refus=1`). L'absence d'entité active redirige avec `?entite=1`.

## Import Excel des risques

Depuis **Registre des risques → Importer Excel** :

1. Télécharger le modèle (`/api/import/template`) ou utiliser un fichier `.xlsx`, `.xls` ou `.csv`.
2. Colonnes reconnues (libellés français ou anglais, accents et casse ignorés) :
   - `Titre` (obligatoire), `Description`, `Référence`
   - `Catégorie` (obligatoire), `Probabilité` (1–5), `Impact` (1–5)
   - `Statut`, `Traitement`, `Propriétaire` (email ou nom), `Échéance`
3. Les lignes invalides sont ignorées et détaillées dans le compte rendu ; les lignes valides sont créées dans l'entité active.
4. Chaque import génère une entrée dans le journal d'audit.

## Exports PDF

Les exports respectent l'entité active et la permission `data.export` :

| Route | Contenu |
| --- | --- |
| `/api/export/risks` | Registre des risques avec criticité et statuts |
| `/api/export/actions` | Plans d'action, responsables et avancement |
| `/api/export/compliance` | Synthèse de conformité par référentiel |

## Journal d'audit et notifications

- **Journal d'audit** (`/audit`) : recherche et filtres par action et par objet. Chaque entrée conserve l'acteur, l'entité, l'objet et un résumé lisible.
- **Échéances & alertes** (`/notifications`) : actions non clôturées arrivant à échéance sous 14 jours ou en retard, revues de risques à planifier et écarts de conformité ouverts. Le compteur d'alertes est affiché dans la barre latérale.

## Scripts

| Commande | Description |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production |
| `npm run start` | Serveur de production (après build) |
| `npm run lint` | Analyse ESLint |
| `npm run db:generate` | Génère le client Prisma |
| `npm run db:push` | Synchronise le schéma avec la base |
| `npm run db:seed` | Charge les données de démonstration |
| `npm run db:reset` | Réinitialise la base et recharge les données |
| `npm run setup` | `generate` + `push` + `seed` |

## Structure du projet

```
prisma/
  schema.prisma        Modèle de données
  seed.mjs             Données de démonstration (2 entités, 4 comptes)
src/
  app/
    (app)/             Pages authentifiées (dashboard, risques, actions, conformité,
                       entités, paramètres, audit, notifications)
    actions/           Server Actions (auth, risques, actions, conformité,
                       entités, utilisateurs, permissions, import)
    api/
      export/          Exports PDF (risques, actions, conformité)
      import/          Modèle Excel d'import
    login/             Page et formulaire de connexion
  components/          Composants UI et formulaires
  lib/
    auth.ts            Sessions, utilisateur courant, entité active
    access.ts          Résolution des permissions effectives
    guards.ts          Gardes serveur (permission, entité)
    audit.ts           Écriture du journal d'audit
    notifications.ts   Calcul des échéances et alertes
    pdf.ts             Génération des exports PDF
    permissions.ts     Catalogue et permissions par défaut
    constants.ts       Libellés, badges, calcul du score et du niveau
    prisma.ts          Client Prisma singleton
    utils.ts           Dates, retards, pourcentages, initiales
```

## Modèle de données

- `Entity` — périmètre organisationnel (code, nom, description, actif)
- `User` / `Session` — comptes, rattachement à une entité et sessions
- `RolePermission` — permissions effectives par rôle
- `Risk` — registre des risques (probabilité, impact, score, niveau, statut, traitement)
- `Control` — mesures de maîtrise liées à un risque
- `Action` — plan d'action lié à un risque et/ou une exigence
- `Framework` / `Requirement` — référentiels et exigences
- `ComplianceAssessment` — évaluation d'une exigence pour une entité (statut, score, preuve, risque lié, évaluateur)
- `AuditLog` — journal des opérations (acteur, action, objet, résumé, métadonnées)

## Règles métier principales

- **Score = probabilité × impact** (1 à 5 chacun, donc 1 à 25).
- Niveaux : `Faible` (1–4), `Modéré` (5–9), `Élevé` (10–14), `Critique` (15–25).
- Une action est **en retard** si son échéance est passée et qu'elle n'est ni terminée ni annulée.
- Le **taux de conformité** est la moyenne des scores des exigences évaluées (les exigences « non applicable » sont exclues).
- Une évaluation de conformité est unique par couple **exigence × entité**.

## Notes

- Projet MVP : les données sont fictives et destinées à la démonstration.
- L'application est conçue pour un déploiement mono-instance (SQLite). Pour la production, prévoir une base PostgreSQL/MySQL et une gestion de sessions adaptée.
