# Rapport d’optimisation — Objectif 4

**CertiPath** · Finalisation du frontend et optimisation du site
Brahem Moslem & Hajjem Ghada · SUP’COM · Encadrante : Dr. Maroua Nouioua

---

## 1. Résultats Lighthouse

Mesures réalisées avec **Lighthouse 12**, avant puis après les optimisations, sur la **version de production**. 6 pages ont été testées, chacune en mode mobile (réseau 4G lent simulé, processeur ralenti) et en mode ordinateur.

### Moyennes sur les 6 pages

| | Performance | Accessibilité | Bonnes pratiques | SEO |
|---|---|---|---|---|
| **Mobile, avant** | 65 | 95 | 96 | 91 |
| **Mobile, après** | **91** | **100** | **100** | **100** |
| **Ordinateur, avant** | 82 | 96 | 96 | 91 |
| **Ordinateur, après** | **100** | **100** | **100** | **100** |

### Détail par page (mobile)

| Page | Performance | LCP | CLS (décalage visuel) | Poids total |
|---|---|---|---|---|
| Accueil | 79 → **89** | 3,8 s → 2,9 s | 0 → 0,097 | 407 → 254 Kio |
| Catalogue | 56 → **91** | 4,0 s → 3,0 s | 0,719 → **0** | 413 → 266 Kio |
| Fiche certification | 59 → **91** | 3,7 s → 3,0 s | 0,671 → **0** | 409 → 277 Kio |
| Ressources | 58 → **92** | 3,7 s → 3,0 s | 0,774 → **0** | 403 → 249 Kio |
| À propos / Contact | 55 → **92** | 3,9 s → 3,0 s | 0,840 → **0** | 401 → 269 Kio |
| Connexion | 82 → **92** | 3,7 s → 3,0 s | 0 → 0 | 393 → 266 Kio |

En mode ordinateur, **les 6 pages obtiennent 100 dans les 4 catégories**.

Rapports complets : `docs/lighthouse/avant/` et `docs/lighthouse/apres/` (fichiers HTML à ouvrir dans un navigateur, plus `resume.json`). Pour relancer la mesure : `node scripts/lighthouse.mjs <port> <dossier> <idCertification>`.

> **Note** : pendant la mesure « avant », les requêtes vers Google Fonts étaient bloquées par l’environnement de test. Leur coût n’est donc pas compté dans le score « avant », qui est plutôt optimiste. Depuis l’auto-hébergement des polices, le site ne dépend plus d’aucun serveur externe.

---

## 2. Problèmes identifiés et corrections

### Performance

| Problème relevé par Lighthouse | Correction apportée |
|---|---|
| **Décalages de mise en page** (CLS jusqu’à 0,84) : le pied de page « sautait » à l’arrivée de chaque page chargée à la demande | Hauteur minimale réservée à la zone principale ; **squelettes de chargement** aux dimensions du contenu attendu |
| **Polices bloquant l’affichage** (Google Fonts, serveur externe) | Polices **auto-hébergées** en woff2 (sous-ensemble latin, 13 à 14 Kio chacune), `font-display: swap`, **préchargement** des deux polices critiques |
| **Pas de compression** des fichiers | Compression **gzip** de toutes les réponses (`compression` dans Express) |
| **Pas de cache navigateur** | Fichiers à nom haché et polices mis en cache **1 an (immutable)** ; `index.html` jamais mis en cache ; catalogue public mis en cache 60 s ; données personnelles en `no-store` |
| **JavaScript inutilisé** au premier chargement | `FormsModule` retiré de l’en-tête (bundle initial : **390,7 → 352,3 Kio**) ; toutes les pages en **lazy loading** |
| **Navigation entre pages** | **Préchargement intelligent** des pages principales 2 s après l’affichage, désactivé en mode économie de données ou sur réseau 2G |
| Requêtes répétées | Cache en mémoire (`shareReplay`) des options de filtres et des ressources |
| Absence de `robots.txt` | Ajouté (back-office et tableau de bord exclus de l’indexation) |

### Accessibilité

| Problème | Correction |
|---|---|
| Pastilles de domaine : contraste 4,42:1 (minimum 4,5:1) | Texte assombri (`$sarcelle-fonce` #0A6158) : **6,39:1** |
| Liens du pied de page sur fond sombre : contraste 3,4:1 | Liens en turquoise : **8,3:1** |
| Surtitre du panneau de connexion : contraste 3,4:1 | Surtitre en turquoise sur fond sombre |
| Ordre des titres sauté (h1 → h3) dans le catalogue | Titre de section `h2` ajouté (visible des lecteurs d’écran) |
| Menu du compte : élément cliquable non focalisable | Fermeture au clic extérieur gérée sans gestionnaire sur un `div` |
| Focus perdu après navigation | Le focus revient au contenu principal à chaque changement de page |

---

## 3. Finalisation du frontend

### Pages du sitemap

Toutes les pages du sitemap de l’objectif 2 sont intégrées. La page **Profil et paramètres** (`/profil`) a été ajoutée pour compléter l’espace membre :

- modification du nom et de l’école ;
- changement de mot de passe, avec vérification que la confirmation est identique ;
- liste des badges et des parcours ;
- suppression du compte, confirmée par le mot de passe.

| Sitemap (objectif 2) | Route |
|---|---|
| Accueil | `/` |
| Catalogue → Fiche (aperçu, prérequis, ressources, avis) | `/certifications`, `/certifications/:id` |
| Mon parcours → Questionnaire, Parcours généré | `/parcours/nouveau`, `/parcours/:id` |
| Ressources (cours, programmes, centres) | `/ressources` |
| Examens blancs → Quiz, Résultats | `/examens`, `/examens/:id` |
| À propos → Qui sommes-nous, FAQ, Contact | `/a-propos` |
| Espace membre → Connexion, Tableau de bord, Badges, Profil | `/connexion`, `/inscription`, `/tableau-de-bord`, `/profil` |
| Back-office | `/admin/**` |

### Composants réutilisables

11 composants partagés dans `shared/components/` :

- `en-tete` et `pied-de-page` ;
- `carte-certification`, `panneau-filtres`, `feuille-de-route` ;
- `jauge-preparation`, `carte-badge`, `carte-question` ;
- `icone` ;
- les nouveaux **`squelette`** (états de chargement) et **`etat-vide`** (listes vides et erreurs).

### Expérience utilisateur

- **Transitions entre les pages** (View Transitions API) et apparition progressive des listes de cartes, désactivées si l’utilisateur demande moins d’animations.
- **Squelettes de chargement** sur le catalogue, l’accueil, les ressources, les examens, la fiche, le parcours et le tableau de bord.
- **États vides et d’erreur** homogènes, avec une action pour en sortir.
- **Notifications** (toasts) pour les succès, les erreurs et les badges obtenus.

---

## 4. Qualité du code

| Outil | Configuration | Résultat |
|---|---|---|
| **ESLint** (frontend) | `angular-eslint` : règles TypeScript, Angular et **accessibilité des templates** | 0 erreur |
| **ESLint** (backend) | `typescript-eslint` recommandé | 0 erreur |
| **Prettier** | Configuration commune (`.prettierrc.json`) | Tout le code est formaté |
| **TypeScript strict** | `strict`, `strictTemplates` | Compilation sans avertissement |
| **Tests unitaires** | `node:test` sur les algorithmes | 26 / 26 réussis |

Commandes, depuis la racine du projet : `npm run lint`, `npm run format`, `npm test`.

---

## 5. Tests réalisés

**Parcours automatisé de bout en bout** sur la version de production, dans un navigateur réel (Chromium) : **21 scénarios réussis sur 21**, sans aucune erreur dans la console.

- Catalogue : filtres conservés dans l’URL, recherche depuis l’en-tête, état vide, fiche introuvable.
- Inscription, puis questionnaire et parcours enregistré, validation d’une étape, examen blanc corrigé, tableau de bord.
- Profil : modification, badges, changement de mot de passe, reconnexion, suppression du compte.
- Accès refusé à une page membre sans connexion, formulaire de contact, back-office administrateur.
- Navigation au clavier : le premier élément focalisable est « Aller au contenu ».
- Affichage mobile (390 px) et tablette (820 px) sur 4 pages : aucun défilement horizontal.

**À vérifier avant la soutenance** : Firefox, Edge et Safari. Seul Chromium était disponible dans l’environnement de test.
