# CertiPath — Projet Web (version finale)

**Le GPS de carrière des certifications IT & Télécom pour les étudiants tunisiens.**

Version finale, objectif 4 : finalisation du frontend et optimisation du site
SUP’COM · Année universitaire 2025/2026
Réalisé par **Brahem Moslem** et **Hajjem Ghada** · Encadrante : **Dr. Maroua Nouioua**

| | |
|---|---|
| Frontend | Angular 19 (composants standalone, signals), SCSS |
| Backend | Node.js 20+, Express, TypeScript, Zod, JWT |
| Base de données | PostgreSQL + Prisma ORM |
| Qualité | ESLint (angular-eslint, typescript-eslint), Prettier, tests `node:test` |

**Lighthouse (moyenne de 6 pages, version de production)** :

| | Performance | Accessibilité | Bonnes pratiques | SEO |
|---|---|---|---|---|
| Mobile | 65 → **91** | 95 → **100** | 96 → **100** | 91 → **100** |
| Ordinateur | 82 → **100** | 96 → **100** | 96 → **100** | 91 → **100** |

Le détail des mesures et des corrections est dans [`docs/RAPPORT_OPTIMISATION.md`](docs/RAPPORT_OPTIMISATION.md).

---

## Sommaire

1. [Lancer le projet](#1-lancer-le-projet)
2. [Choix du framework et des technologies](#2-choix-du-framework-et-des-technologies)
3. [Fonctionnalités développées](#3-fonctionnalités-développées)
4. [Architecture et organisation du code](#4-architecture-et-organisation-du-code)
5. [Logique métier](#5-logique-métier)
6. [API REST](#6-api-rest)
7. [Tests et qualité](#7-tests-et-qualité)
8. [Collaboration et Git](#8-collaboration-et-git)
9. [Dépendances](#9-dépendances)
10. [Objectif 4 : finalisation et optimisation](#10-objectif-4--finalisation-et-optimisation)

---

## 1. Lancer le projet

### Prérequis

- **Node.js 20 ou plus** (avec npm)
- **PostgreSQL 14 ou plus**, ou **Docker** pour le lancer en une commande
- Git et VS Code recommandés

### Étapes

```bash
# 1) Démarrer PostgreSQL (Docker)
docker compose up -d

# 2) Lancer l'API
cd backend
cp .env.example .env                  # Windows : copy .env.example .env  — puis changez JWT_SECRET
npm install
npx prisma db push                    # crée les tables à partir de prisma/schema.prisma
npm run db:seed                       # remplit la base : catalogue, questions, ressources, comptes
npm run dev                           # API sur http://localhost:3000/api

# 3) Lancer le site Angular (dans un deuxième terminal, depuis la racine du projet)
cd frontend
npm install
npm start                             # site sur http://localhost:4200
```

Ouvrez **http://localhost:4200**. En développement, les appels `/api` sont redirigés vers le port 3000 par `proxy.conf.json`.

Depuis la racine, `npm run installer` installe les deux projets d’un coup.

### Version de production (un seul serveur)

```bash
npm run build                          # compile le site Angular puis l'API
cd backend && npx prisma db push
NODE_ENV=production npm start          # site + API sur http://localhost:3000
```

En production, l’API sert aussi le site Angular compilé :
- compression gzip ;
- cache d’un an pour les fichiers à nom haché et les polices ;
- `index.html` jamais mis en cache ;
- routage Angular conservé, toute URL hors `/api` renvoyant le site.

### Comptes de démonstration

| Rôle | E-mail | Mot de passe |
|---|---|---|
| Administrateur (back-office) | admin@certipath.tn | Admin123! |
| Étudiant | demo@certipath.tn | Demo1234! |

Vous pouvez aussi créer votre propre compte depuis « S’inscrire ».

### Sans Docker

Créez une base `certipath` dans votre PostgreSQL, puis modifiez `DATABASE_URL` dans `backend/.env` :
`postgresql://UTILISATEUR:MOT_DE_PASSE@localhost:5432/certipath?schema=public`

### Installation pas à pas sous Windows (sans Docker)

Prérequis : Node.js 20+, Git et PostgreSQL 14+ installé avec **pgAdmin**.

**1. Cloner le projet dans un dossier au chemin court** (par exemple `C:\dev`). Un chemin trop long, comme un dossier sous `AppData`, fait échouer `npm install` (voir « Problèmes fréquents »).

```powershell
cd C:\dev
git clone https://github.com/brahemmoslem22-stack/certipath.git
cd certipath
npm run installer
```

**2. Créer l’utilisateur et la base** : dans pgAdmin, clic droit sur le serveur PostgreSQL, puis **Query Tool**. Exécutez les deux commandes **une par une** (F5 après chacune), car `CREATE DATABASE` ne peut pas être lancé avec une autre instruction :

```sql
CREATE ROLE certipath LOGIN PASSWORD 'certipath' CREATEDB;
```

```sql
CREATE DATABASE certipath OWNER certipath;
```

**3. Configurer l’API** :

```powershell
cd backend
copy .env.example .env
```

Dans `backend\.env`, remplacez `JWT_SECRET` par une chaîne aléatoire d’au moins 32 caractères. Si votre PostgreSQL n’écoute pas sur le port 5432 (par exemple 5433 quand plusieurs versions sont installées), corrigez le port dans `DATABASE_URL`.

**4. Créer les tables et les données de démonstration** (toujours dans `backend`) :

```powershell
npx prisma db push
npm run db:seed
```

**5. Lancer le projet dans deux terminaux** :

```powershell
# Terminal 1, dans backend
npm run dev
```

```powershell
# Terminal 2, dans frontend
npm start
```

Ouvrez **http://localhost:4200**. Les fois suivantes, seule l’étape 5 est nécessaire. Arrêtez chaque serveur avec **Ctrl+C**.

### Commandes utiles

| Dossier | Commande | Rôle |
|---|---|---|
| racine | `npm run lint` | ESLint sur le backend et le frontend |
| racine | `npm run format` | Formate tout le code avec Prettier |
| backend | `npm test` | Tests unitaires |
| backend | `npm run typecheck` | Vérification TypeScript |
| backend | `npm run db:reset` | Recrée la base et relance le seed |
| backend | `npx prisma studio` | Interface graphique pour explorer la base |
| frontend | `npm run build` | Build de production dans `dist/certipath` |
| frontend | `npm run lint` | ESLint, dont les règles d’accessibilité des templates |

### Problèmes fréquents

- **`Can't reach database server`** : PostgreSQL n’est pas démarré, ou `DATABASE_URL` est incorrect.
- **`JWT_SECRET doit contenir au moins 32 caractères`** : renseignez une chaîne plus longue dans `.env`.
- **`spawn C:\Windows\system32\cmd.exe ENOENT` pendant `npm install`** (Windows) : le chemin du dossier du projet est trop long. Clonez-le dans un dossier court comme `C:\dev`.
- **`authentification par mot de passe échouée pour l’utilisateur « postgres »`** : utilisez le Query Tool de pgAdmin, qui garde le mot de passe enregistré, pour créer l’utilisateur et la base (étape 2 ci-dessus).
- **Port 4200 ou 3000 déjà utilisé** : `npm start -- --port 4300`, ou changez `PORT` dans `.env` (ainsi que `proxy.conf.json`).

---

## 2. Choix du framework et des technologies

### Frontend : Angular

Angular est imposé par le cahier des charges ; c’est aussi un bon choix pour ce projet :

- **Framework complet** : routage, formulaires, client HTTP et injection de dépendances sont intégrés, sans bibliothèques tierces à assembler.
- **TypeScript natif** : les modèles de données (certification, parcours, examen) sont typés de bout en bout, ce qui évite beaucoup d’erreurs.
- **Structure imposée** : composants, services, guards et intercepteurs donnent une organisation claire, facile à partager à deux.
- **Angular 19 moderne** : composants *standalone*, **signals** pour la gestion d’état, nouveau contrôle de flux (`@if`, `@for`) et chargement des pages à la demande.

**Gestion des états** : chaque page garde son état dans des **signals** (`signal`, `computed`). L’état global (utilisateur connecté, notifications) vit dans des services injectables (`AuthService`, `NotificationService`). C’est l’équivalent Angular des Hooks/Redux cités dans le sujet, sans dépendance supplémentaire.

**Styles** : SCSS personnalisé plutôt qu’un framework CSS. Les tokens de la charte graphique de l’objectif 2 (couleurs, polices, rayons) sont dans `src/styles/_tokens.scss` : le site reste fidèle aux maquettes sans surcharger les composants.

### Backend : Node.js + Express

- **Même langage (TypeScript) côté client et côté serveur** : un seul langage à maîtriser pour le binôme.
- **Express** est léger et très documenté ; il suffit pour une API REST de cette taille.
- **Zod** valide toutes les données reçues ; les messages d’erreur, en français, sont réutilisés par le frontend.

### Base de données : PostgreSQL + Prisma

- **PostgreSQL** (relationnelle SQL, imposée) gère bien les relations du projet, en particulier le graphe des **prérequis** entre certifications.
- **Prisma** décrit le schéma dans un seul fichier lisible (`schema.prisma`), génère des requêtes typées et gère les migrations.

---

## 3. Fonctionnalités développées

### Pages (13 pages dynamiques)

| Page | Route | Ce qu’elle fait |
|---|---|---|
| Accueil | `/` | Présentation, 3 piliers, certifications populaires et domaines chargés depuis l’API |
| Catalogue | `/certifications` | Recherche en direct, filtres (domaine, niveau, éditeur, budget), tri, pagination ; filtres conservés dans l’URL |
| Fiche certification | `/certifications/:id` | Infos clés, onglets (aperçu, prérequis, ressources, avis), position dans un parcours, formulaire d’avis |
| Générateur de parcours | `/parcours/nouveau` | Questionnaire en 4 étapes, aperçu pour un visiteur, enregistrement pour un membre |
| Mon parcours | `/parcours/:id` | Feuille de route, validation des étapes, score de préparation, ressources de l’étape en cours |
| Ressources | `/ressources` | Cours gratuits, programmes étudiants, centres d’examen ; onglets et recherche |
| Examens blancs | `/examens` | Liste des examens disponibles et historique des tentatives |
| Examen | `/examens/:id` | Quiz chronométré, questions marquées, correction détaillée, résultats par thème |
| Profil et paramètres | `/profil` | Informations, mot de passe, badges, parcours, suppression du compte |
| Tableau de bord | `/tableau-de-bord` | Indicateurs, parcours en cours, évolution des scores, badges, rappels d’expiration, profil |
| Profil et paramètres | `/profil` | Informations, changement de mot de passe, badges, parcours, suppression du compte |
| À propos | `/a-propos` | Qui sommes-nous, FAQ, **formulaire de contact** |
| Connexion / Inscription | `/connexion`, `/inscription` | Comptes avec validation et retour à la page demandée |
| Back-office | `/admin/**` | Statistiques et gestion : certifications, questions, ressources, avis, messages, utilisateurs, éditeurs |

### Formulaires dynamiques

- **Inscription et connexion** : validation en direct, règles du mot de passe, affichage ou masquage du mot de passe, messages d’erreur du serveur.
- **Recherche** : barre de recherche globale dans l’en-tête, recherche instantanée (avec délai) dans le catalogue et les ressources.
- **Contact** : validation, compteur de caractères, champ piège anti-robots, limite d’un message par minute et par e-mail ; les messages sont lus et traités dans le back-office.
- **Questionnaire** en 4 étapes avec barre de progression et budget personnalisable.
- **Avis** sur une certification (note de difficulté et commentaire), publiés après modération.
- **Back-office** : création et modification de certifications (avec choix des prérequis), de questions (options dynamiques), de ressources et d’éditeurs.

### Interactions utilisateur

- **Notifications** (toasts) pour les succès, les erreurs et les badges obtenus.
- **Filtres** combinables et partageables par lien.
- **Animations** légères : survol des cartes, jauge de progression animée, ouverture de la FAQ. Elles sont désactivées si l’utilisateur a activé la réduction des animations.
- **Minuteur** d’examen avec envoi automatique à la fin du temps et alerte avant de quitter la page.
- **Menu mobile**, menu du compte, onglets et accordéons accessibles au clavier.

### Gestion des données

Backend complet relié à PostgreSQL (et non une simple simulation d’API) : 14 tables, authentification JWT, rôles (étudiant, professionnel, administrateur), correction des examens côté serveur et attribution automatique des badges.

### Responsive et accessibilité

- Trois mises en page : mobile (moins de 600 px), tablette (600 à 1 024 px), ordinateur (plus de 1 024 px).
- Balises sémantiques (`header`, `nav`, `main`, `footer`, `section`, `article`), lien « Aller au contenu », focus visible.
- Contrastes conformes WCAG AA (vérifiés à l’objectif 2), libellés de formulaires, attributs ARIA (onglets, minuteur, jauges).
- Les statuts ne reposent jamais sur la couleur seule (« Réussie », « À venir » sont écrits).

---

## 4. Architecture et organisation du code

```
certipath-app/
├── README.md
├── package.json                     # scripts communs (installer, lint, build, start)
├── docker-compose.yml               # PostgreSQL local
├── docs/
│   ├── RAPPORT_OPTIMISATION.md      # objectif 4 : mesures et corrections
│   └── lighthouse/                  # rapports Lighthouse avant / après
├── scripts/lighthouse.mjs           # relance des mesures Lighthouse
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma            # modèles relationnels
│   │   └── seed.ts                  # données initiales
│   ├── src/
│   │   ├── config/                  # db.ts, env.ts
│   │   ├── controllers/             # auth, certification, parcours, exam, user, admin, contact
│   │   ├── middlewares/             # auth (JWT), role (ADMIN), error, cache HTTP
│   │   ├── routes/                  # une route par contrôleur
│   │   ├── services/                # parcours-generator, score-calculator
│   │   ├── types/
│   │   └── server.ts
│   ├── tests/                       # tests unitaires
│   ├── .env.example
│   ├── eslint.config.js
│   └── package.json
└── frontend/
    └── src/
        ├── app/
        │   ├── core/                # guards, interceptors, models, services, strategies (préchargement)
        │   ├── shared/components/   # en-tête, pied de page, cartes, filtres, feuille de route, jauge, badge,
        │   │                        # question, icône, squelette (chargement), état vide
        │   ├── features/            # une page par dossier (accueil, catalogue, …, profil, admin)
        │   ├── app.routes.ts        # routes et guards
        │   └── app.config.ts
        ├── assets/fonts/            # polices auto-hébergées (woff2)
        ├── styles/_tokens.scss      # charte graphique
        └── styles.scss
```

**Conventions de nommage**

- Fichiers en `kebab-case` (`fiche-certification.component.ts`) ; classes en `PascalCase` (`FicheCertificationComponent`).
- Code métier en **français**, comme le domaine du projet : `parcours`, `etapes`, `tentatives`.
- Préfixe de sélecteur `cp-` pour tous les composants Angular.
- Tables SQL en `snake_case` (`etapes_parcours`), champs Prisma en `camelCase`.

**Composants réutilisables**, repérés dans les wireframes de l’objectif 2 : `EnTete`, `PiedDePage`, `CarteCertification`, `PanneauFiltres`, `FeuilleDeRoute`, `JaugePreparation`, `CarteBadge`, `CarteQuestion`.

---

## 5. Logique métier

### Génération du parcours — `parcours-generator.service.ts`

1. **Cibles** : certifications du domaine choisi, du niveau de l’étudiant jusqu’à un niveau au-dessus.
2. **Prérequis** : ajout récursif des prérequis, y compris d’autres domaines. Ceux plus faciles que le niveau déclaré sont considérés comme acquis.
3. **Tri topologique** (algorithme de Kahn) sur le graphe orienté acyclique des prérequis ; à égalité, niveau puis coût croissants.
4. **Budget** : une certification qui dépasse le budget restant est exclue, ainsi que celles qui en dépendent ; la raison est affichée.
5. **Totaux** : coût en dinars et durée ajustée au temps disponible (`durée × 6 h / heures par semaine`).

Le back-office refuse un prérequis qui créerait une boucle.

### Score de préparation et badges — `score-calculator.service.ts`

- **Correction côté serveur** : le navigateur ne reçoit jamais les bonnes réponses avant d’avoir envoyé les siennes.
- **Score de préparation** = moyenne pondérée des 5 derniers examens (le plus récent compte 5 fois), réduite tant qu’il y a moins de 3 tentatives.
- **7 badges** attribués automatiquement : Premier pas, Cap fixé, Série de 7 jours, 10 examens, Sans faute, Certifié, Associé Cloud.

---

## 6. API REST

Préfixe : `/api`. Les réponses sont en JSON ; les erreurs ont la forme `{ "message": "...", "details": [...] }`.

| Méthode | Route | Accès | Rôle |
|---|---|---|---|
| POST | `/auth/inscription` · `/auth/connexion` | Public | Créer un compte, se connecter (jeton JWT) |
| GET | `/auth/moi` | Membre | Profil courant |
| GET | `/certifications` | Public | Catalogue : `q`, `domaine`, `niveau`, `editeurId`, `budgetMax`, `avecExamen`, `tri`, `page` |
| GET | `/certifications/populaires` · `/certifications/filtres` | Public | Accueil, options des filtres |
| GET | `/certifications/:id` | Public | Fiche détaillée |
| POST | `/certifications/:id/avis` | Membre | Publier un avis (modéré) |
| GET | `/ressources` | Public | Ressources : `type`, `certificationId`, `q` |
| POST | `/contact` | Public | Envoyer un message |
| POST | `/parcours/generer` | Public / Membre | Aperçu (visiteur) ou parcours enregistré (membre) |
| GET | `/parcours` · `/parcours/:id` | Membre | Mes parcours |
| PATCH | `/parcours/:id/etapes/:etapeId` | Membre | Valider ou annuler une étape |
| DELETE | `/parcours/:id` | Membre | Supprimer un parcours |
| GET | `/examens/:certificationId` | Membre | Démarrer un examen blanc |
| POST | `/examens/:certificationId/tentatives` | Membre | Envoyer ses réponses, obtenir la correction |
| GET | `/examens/tentatives` | Membre | Historique |
| GET | `/moi/tableau-de-bord` · `/moi/badges` | Membre | Données du tableau de bord |
| PATCH | `/moi/profil` · `/moi/mot-de-passe` | Membre | Modifier son profil |
| GET/POST/PUT/PATCH/DELETE | `/admin/...` | Admin | Statistiques, certifications, questions, ressources, avis, messages, utilisateurs, éditeurs |

Exemple rapide :

```bash
curl -X POST http://localhost:3000/api/parcours/generer \
  -H "Content-Type: application/json" \
  -d '{"niveau":"DEBUTANT","domaine":"CLOUD","budgetMaxTND":1500,"heuresSemaine":6}'
```

---

## 7. Tests et qualité

### Tests unitaires (backend)

```bash
cd backend && npm test
```

26 tests couvrent les algorithmes principaux :

- **Parcours** : ordre des prérequis, budget et exclusions en cascade, prérequis acquis selon le niveau, ajustement de la durée, détection des cycles.
- **Score** : score de préparation pondéré, séries de jours consécutifs, correction d’un examen et résultats par thème.

### Tests manuels réalisés

| Domaine | Vérification |
|---|---|
| Liens et navigation | Menu, fil d’Ariane, liens entre pages, page 404, retour après connexion |
| Formulaires | Champs obligatoires, formats invalides, messages du serveur, limite anti-spam du contact |
| Parcours complet | Inscription, questionnaire, parcours enregistré, validation d’étape, examen, tableau de bord |
| Droits | Pages membre sans compte (redirection), back-office interdit à un étudiant, API protégée par rôle |
| Responsive | 390 px (mobile), tablette, 1 366 px ; aucun défilement horizontal sur mobile |
| Navigateurs | Testé sous Chromium ; à vérifier aussi sous Firefox, Edge et Safari avant la soutenance |

### Performance

- Chaque page est **chargée à la demande** (lazy loading) : le premier chargement ne contient que le nécessaire.
- Aucune image lourde : icônes et illustrations en SVG.
- `ChangeDetectionStrategy.OnPush` et signals limitent les recalculs d’affichage.
- Pagination côté serveur pour le catalogue et les utilisateurs.

### Sécurité

- Mots de passe hachés avec **bcrypt** ; jeton **JWT** vérifié à chaque requête protégée.
- Rôle **ADMIN** vérifié côté serveur, pas seulement par les guards Angular.
- Validation **Zod** de toutes les entrées ; en-têtes de sécurité **Helmet** ; CORS limité à l’origine du site.
- Redirection après connexion limitée aux chemins internes (pas de redirection ouverte).

---

## 8. Collaboration et Git

### Branches

- `main` : version stable, présentée au jury.
- `develop` : intégration des fonctionnalités terminées.
- `feature/<nom>` : une branche par fonctionnalité (`feature/catalogue`, `feature/examens`, `feature/contact`…), fusionnée dans `develop` par pull request.

### Messages de commit

Format court et explicite, à l’impératif :

```
feat(catalogue): ajouter le filtre par budget
fix(examen): envoyer les réponses à la fin du minuteur
docs(readme): décrire les étapes de lancement
test(parcours): couvrir l'exclusion par budget
```

### Suivi des tâches

Les tâches sont suivies dans un tableau (GitHub Projects, Trello ou Notion) avec les colonnes « À faire », « En cours », « En revue » et « Terminé ».

### Publier sur GitHub

```bash
git init
git add .
git commit -m "feat: version initiale de CertiPath (objectif 3)"
git branch -M main
git remote add origin https://github.com/<votre-compte>/certipath.git
git push -u origin main
```

Le fichier `.gitignore` exclut déjà `node_modules`, `dist` et `.env`.

---

## 9. Dépendances

### Backend

| Paquet | Rôle |
|---|---|
| express | Serveur HTTP et routage de l’API |
| @prisma/client, prisma | Accès typé à PostgreSQL, migrations |
| zod | Validation des données reçues |
| jsonwebtoken | Jetons d’authentification |
| bcryptjs | Hachage des mots de passe |
| helmet, cors | En-têtes de sécurité, accès depuis le frontend |
| morgan | Journal des requêtes en développement |
| dotenv | Variables d’environnement (`.env`) |
| typescript, tsx | Compilation et exécution TypeScript, lancement des tests |

### Frontend

| Paquet | Rôle |
|---|---|
| @angular/core, common, router, forms, platform-browser | Framework, routage, formulaires réactifs |
| rxjs | Flux asynchrones (requêtes HTTP, recherche avec délai) |
| zone.js | Détection des changements Angular |
| @angular/cli, @angular-devkit/build-angular | Serveur de développement et build |

Les polices **Space Grotesk** et **DM Sans** sont chargées depuis Google Fonts.

---

> Les prix des examens sont **indicatifs** (prix publics convertis à environ 3,1 TND/USD) et se mettent à jour depuis le back-office. Les questions d’examen blanc sont des questions d’entraînement, pas les questions officielles.

---

## 10. Objectif 4 : finalisation et optimisation

Toutes les mesures et corrections sont détaillées dans [`docs/RAPPORT_OPTIMISATION.md`](docs/RAPPORT_OPTIMISATION.md). En résumé :

### Finalisation du frontend
- **Toutes les pages du sitemap** sont intégrées, dont la nouvelle page **Profil et paramètres** (`/profil`).
- **Composants réutilisables** : `squelette` (états de chargement) et `etat-vide` (listes vides, erreurs) s’ajoutent aux 9 composants existants.
- **Routage complet** : pages chargées à la demande, préchargement intelligent des pages principales, transitions animées entre les pages, focus replacé sur le contenu après chaque navigation.

### Expérience utilisateur
- **Squelettes de chargement** sur toutes les pages qui attendent des données, au lieu d’un simple spinner.
- **Animations légères** : fondu entre les pages, apparition progressive des cartes. Elles respectent le réglage « réduire les animations » du système.
- **Accessibilité corrigée** : contrastes, ordre des titres, navigation au clavier. Score Lighthouse : **100**.

### Performance
- **Polices auto-hébergées** et préchargées : plus aucune requête vers un serveur externe.
- **Compression gzip** ; **cache HTTP** d’un an pour les fichiers à nom haché, de 60 s pour le catalogue, `no-store` pour les données personnelles.
- **Bundle initial réduit** de 390,7 à 352,3 Kio ; mise en cache en mémoire des données stables.
- **Plus aucun décalage de mise en page** pendant le chargement des pages (CLS de 0,84 à 0 sur 5 des 6 pages ; 0,097 sur l’accueil, sous le seuil de 0,1).

### Qualité du code
- **ESLint** sur les deux projets, dont les règles d’accessibilité des templates Angular : **0 erreur**.
- **Prettier** : code formaté de façon homogène.
- 26 tests unitaires, TypeScript strict.
