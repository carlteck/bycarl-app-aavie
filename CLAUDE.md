@AGENTS.md

# Projet : AAVIE (Assistant Administratif Virtuel Intelligent et Éducatif)

Application mobile/web (Expo) de simplification des démarches administratives.
Cahier des charges complet rédigé par Amanda GOMME (01/07/2024) — résumé ci-dessous pour guider le développement.

**Domaine officiel** : [aavieapp.com](https://aavieapp.com/). Utiliser ce domaine pour les liens
publics, les URL de retour d'authentification et les mentions produit.

**Nom de l'application** : AAVIE (`name` dans [app.config.ts](app.config.ts)). Toujours écrire **AAVIE en majuscules** dans les textes visibles, y compris la marque dans les en-têtes. Les URL, identifiants techniques et noms de fichiers conservent leur casse.

**Identifiants natifs** : `com.aavie.app` (`ios.bundleIdentifier` et `android.package`), décidé le
2026-09-04. Ils remplacent `fr.aavie.app`, dont les deux fiches de test ont été supprimées chez
Apple et Google. Un identifiant n'a pas besoin de correspondre à un domaine détenu : il doit
seulement être unique dans chaque store.

⚠️ **Ce choix est définitif.** Google Play réserve un nom de paquet **à vie** dès le premier envoi
d'un binaire : `fr.aavie.app` est désormais brûlé et ne pourra jamais être réutilisé, et
`com.aavie.app` le sera à son tour au premier dépôt. Ne jamais le modifier ensuite — cela
créerait une seconde application, sans les installations ni les avis de la première. Après tout
changement d'identifiant, régénérer les projets natifs (`expo prebuild --clean`) et prévoir de
nouveaux identifiants de signature côté EAS.

## Décisions utilisateur — 5 septembre 2026

- **Périmètre : application mobile uniquement**, dans `bycarl-app-aavie`. Le site peut être lu pour vérifier le contrat de son API mobile fermée, mais ne doit jamais être modifié depuis ce dépôt.
- **Proposition A « L’essentiel » validée** pour l’accueil public. Référence : [directions-mobile.html](design/propositions/directions-mobile.html), variante A. L’utilisateur a refusé la simple recoloration et la longue liste de cartes uniformes : il veut une nouvelle composition moderne.
- **Accueil public distinct de l’espace utilisateur** : `/` présente AAVIE à tous ; seuls `/a-propos`, `/connexion` et `/inscription` sont également publics. La route technique `/auth/callback` est également accessible pour terminer la confirmation d’e-mail. Les services restent derrière l’authentification. Ne pas placer de services utilisables ni de données personnelles sur l’accueil public.
- **Composition A**, implémentée dans [src/app/index.tsx](src/app/index.tsx) : petit logo officiel et lien « À propos », illustration native de deux cartes décalées sur un disque turquoise doux, titre « Moins de papiers. Plus de sérénité. », description courte, mention Guyane. Un seul bouton plein « Créer mon compte » et un lien « Déjà un compte ? Se connecter ». Aucun catalogue de huit cartes sur cette page.
- Le titre éditorial de cet accueil utilise une taille spécifique (33–38), distincte des titres fonctionnels des autres écrans. Conserver la police système, le thème sombre, les zones sûres, les cibles tactiles de 48 points minimum et le défilement sur petit écran/grands caractères. L’illustration est décorative, masquée aux lecteurs d’écran et retirée aux très grandes tailles de texte.
- **Extension approuvée aux écrans connectés** : direction A conservée. L’accueil connecté présente désormais l’assistant dans l’encart bleu principal, avec saisie et dictée d’une question. Cette question reste locale : le service IA n’est pas branché. Les accès rapides et échéances réelles restent disponibles.
- Le catalogue complet est dans `/services` (`src/app/(tabs)/services.tsx`), sous `Stack.Protected`, avec les trois groupes « Se faire aider », « M’organiser », « M’informer ». Sur téléphone, la barre basse est **Accueil / Assistant / Services / Compte** (décision utilisateur du 6 novembre 2026), et l'application s'ouvre sur l'Accueil. Planificateur, Ressources et Annuaire vivent dans la pile protégée, hors des onglets natifs, et s’ouvrent depuis Services avec un retour explicite. ⚠️ Ne pas les déclarer comme `NativeTabs.Trigger hidden` : Expo Native Tabs ignore alors la navigation vers leurs cartes. Sur tablette, la barre basse est remplacée par un sidebar persistant contenant tous les services.
- Le mode tablette est déterminé par le plus petit côté de l’écran (au moins 600 points), et non par la largeur seule, afin de ne pas traiter un téléphone en paysage comme une tablette.
- Les écrans Ressources, Annuaire, Compte et Planificateur reprennent la composition aérée, les titres éditoriaux, les surfaces turquoise douces et les arrondis de la direction A. Le Planificateur affiche une synthèse des échéances à venir et en retard, puis des filtres À venir / En retard / Toutes ; son formulaire sert à l’ajout comme à la modification, avec confirmation avant suppression. Les échéances sont présentées en lignes avec un pavé date, via `reminder-row.tsx`, partagé avec les notifications. Les ressources indisponibles restent annoncées « En préparation » sans contenu fictif.
- Les écrans connectés n'affichent qu'un titre principal. `PageHeader` ne porte plus de sur-titre en capitales ni d'icône décorative répétée ; connexion et inscription ne répètent pas le titre de leur barre dans le formulaire.
- Un état vide ou d'erreur doit indiquer l'action suivante et la déclencher réellement. Sur l'accueil, une échéance passée prime sur le message d'absence de dates futures : ne jamais afficher deux conclusions contradictoires.
- **Authentification mobile actuelle : Supabase Auth**, via `signInWithPassword`, `signUp` et `onAuthStateChange` dans [auth-context.tsx](src/context/auth-context.tsx). Les utilisateurs sont dans `auth.users`. Les secrets ne doivent jamais être consignés ici. Un nom d’adresse contenant « admin » ne confère aucun privilège ; seul `app_metadata.role` est lu pour le rôle applicatif.
- **Confirmation d’e-mail** : flux PKCE configuré dans le client, cible `https://aavieapp.com/app/auth`, retour `aavie://auth/callback`, puis échange du code contre une session. La page de relais et la liste des redirections Supabase sont des dépendances externes à vérifier lors du déploiement ; elles ne sont pas vérifiées par les tests locaux.
- **Inscription mobile** : trois étapes locales (accès, profil, consentement) dans un seul composant afin de conserver les valeurs au retour. La création ne part qu'à la dernière étape avec les identifiants des versions légales actives. Ne jamais remplacer ce contrôle par une simple case client sans identifiants serveur.
- Les crédits et forfaits du compte unifié sont lus depuis `credits.php`. Les données locales synchronisées restent isolées par identifiant Supabase ; les anciens enregistrements sans propriétaire ne sont pas automatiquement attribués au premier compte connecté.

## Contexte et mission

- Public prioritaire : Guyane française et DROM-COM, confrontés à l'illectronisme, l'illettrisme et à l'isolement géographique face à une administration de plus en plus dématérialisée.
- Vocation : décomplexer l'administration, rendre les démarches accessibles à tous quel que soit le niveau numérique, et accompagner vers l'autonomie (pas de dépendance permanente à l'app).
- Ambition d'extension : France hexagonale (zones rurales, personnes âgées, situations de handicap), puis adaptation internationale.

## Public cible

- Particuliers, professionnels (TPE/indépendants), ressortissants étrangers, personnes en situation de handicap.

## Accessibilité (exigence transverse, à intégrer dès la conception, pas en option)

- **Handicap visuel** : compatibilité lecteurs d'écran (VoiceOver/TalkBack équivalents web NVDA/JAWS), synthèse vocale, contraste/taille de texte ajustables, navigation clavier complète.
- **Handicap auditif** : sous-titres/transcriptions, guides visuels/infographies, option langue des signes.
- **Motricité réduite** : compatibilité dispositifs d'assistance, commandes vocales, navigation simplifiée (cibles tactiles larges, parcours courts).
- **Troubles cognitifs/apprentissage** : UI épurée et linéaire, tutoriels pas-à-pas, pictogrammes, bouton « besoin d'aide » toujours visible.

## Modules fonctionnels clés

1. **Assistant administratif** — accompagnement IA/humain pas-à-pas, rappels d'échéances, tutoriels interactifs.
2. **Veille technique et informationnelle** — suivi des évolutions législatives (locales, DROM-COM, nationales).
3. **Outil de sauvegarde** — coffre-fort documentaire, sync cloud.
4. **Aide rédactionnelle** — modèles de lettres/documents, assistance IA à la rédaction.
5. **Planificateur administratif** — calendrier, alertes, échéances.
6. **Gestion de budget** — suivi revenus/dépenses, spécificités indépendants/cotisations/impôts locaux.
7. **Centre de ressources** — guides, vidéos, espace communautaire/questions à des experts.
8. **Annuaire administratif** — services locaux/nationaux/internationaux avec contact direct.

## Contraintes techniques

- **Multilingue** : français (référence), anglais, espagnol, portugais et créole haïtien (`ht`,
  drapeau 🇭🇹). `LocaleProvider` fusionne les phrases mobiles avec le sous-ensemble utilisé des
  dictionnaires du site ; toute absence retombe sur le français. `tests/i18n.test.cjs` interdit une
  différence de clés entre langues. Les contenus éditoriaux distants restent dans leur langue
  d’origine. ⚠️ Le créole haïtien doit encore être relu par un locuteur natif.
- **Sécurité** : chiffrement des données personnelles, authentification forte (biométrie).
- **Multiplateforme** : mobile + web (cohérent avec la stack Expo actuelle, voir [AGENTS.md](AGENTS.md)).
- **Personnalisation** : interface adaptable par utilisateur (fonctionnalités mises en avant selon ses besoins).

## Charte graphique

Charte mobile officielle : [docs/charte-graphique-aavie-mobile.pdf](docs/charte-graphique-aavie-mobile.pdf) (v1.0, août 2026) — **source de vérité**, prévaut sur les captures CDC brutes plus anciennes dans [docs/](docs/) (couleurs/rôles réorganisés pour mobile, ex. rouge corail volontairement écarté des CTA par défaut).

**Logo** : fichier vectoriel officiel de la charte fourni (pack `aavie-logo-final-v2`, sources SVG dans [docs/charte-source/svg/](docs/charte-source/svg/)) — anneau turquoise + bulle de dialogue corail souriante sur fond bleu profond plein (pas un dégradé — voir `aavie-icon-master.svg`), conforme à la description §03. Tous les exports PNG dans [assets/images/](assets/images/) sont régénérés depuis ce pack via ImageMagick/`rsvg-convert` (pas de dégradé simulé côté app) : `icon.png` (icône d'app iOS/Android/web, 1024×1024 opaque), `android-icon-background.png`/`android-icon-foreground.png`/`android-icon-monochrome.png` (icône adaptative Android — la monochrome est rendue depuis `aavie-mark-monochrome.svg` puis convertie en silhouette blanche sur transparent par extraction d'alpha), `favicon.png` (48×48), `splash-icon.png` et `aavie-logo-mark.png` (anneau + bulle complets, détourés, utilisés dans [page-header.tsx](src/components/page-header.tsx) sur l'écran d'accueil — **l'anneau turquoise fait désormais partie du PNG lui-même**, ne plus le simuler avec un fond en dégradé autour du mark), `play-store-icon-512.png` et `play-store-feature-graphic.png` (visuels de fiche Google Play, uploadés manuellement dans Play Console — aucun rapport avec le build). Le bundle Icon Composer par défaut d'Expo (`assets/expo.icon`, symbole "expo" générique) a été supprimé — `ios.icon` retombe sur l'`icon` top-level standard dans [app.json](app.json). Si une nouvelle version du pack est fournie, régénérer tous ces exports depuis les nouveaux SVG plutôt que de retoucher les PNG à la main.

**Hiérarchie fonctionnelle des couleurs** (voir [src/constants/theme.ts](src/constants/theme.ts) `Palette`/`Colors`, §02-03 du PDF) :

| Rôle              | Couleur                   | Usage                                                                                                    | Token                              |
| ----------------- | ------------------------- | -------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| Fond principal    | Blanc `#FFFFFF`           | Écrans, cartes, contenu (dominant)                                                                       | `background`                       |
| Texte principal   | Gris anthracite `#222222` | Paragraphes, informations essentielles                                                                   | `text`                             |
| Action principale | Bleu profond `#0E74C7`    | Boutons, navigation, liens                                                                               | `primary` (+ `primaryPressed`)     |
| Texte secondaire  | Gris moyen `#666666`      | Légendes, dates, métadonnées                                                                             | `textSecondary`                    |
| État sélectionné  | Bleu turquoise `#00E7C7`  | Identité, sélection, surfaces secondaires (badges, tags)                                                 | `turquoise` (+ `turquoisePressed`) |
| Accent            | Rouge corail `#E81E4E`    | Logo, badges, attention ponctuelle — **jamais un CTA par défaut** (évoque alerte/suppression sur mobile) | `accent` (+ `accentPressed`)       |

- `primary`/`accent`/`turquoise` sont des couleurs de marque fixes (identiques clair/sombre) ; chacune a une variante `*Pressed` plus foncée pour l'état pressé, via le pattern `type={pressed ? 'xPressed' : 'x'}` (voir `annuaire-entry-card.tsx`, `onboarding-screen.tsx`).
- **Composants de référence (§03 PDF)** : bouton plein `primary` = action principale (« Continuer ») ; bouton contour `primary` = action secondaire (« Plus tard », voir [src/components/outline-button.tsx](src/components/outline-button.tsx)) ; ne jamais coder une info uniquement par la couleur (toujours texte/icône associé).
- **Typographie (§04 PDF)** : police système uniquement pour le numérique (SF/Roboto, déjà en place) — Calibri/Open Sans réservés à l'imprimé. Échelle à 5 niveaux dans `TypeScale` ([src/constants/theme.ts](src/constants/theme.ts)) et `ThemedText` : `screenTitle` (24/gras), `sectionTitle` (18/gras), `body` (16/normal, défaut), `label` (14/demi-gras), `caption` (12/normal). `brand` (30/gras) est une exception hors charte réservée au seul logotype "AAVIE" texte.
- **Logo** : bulle de dialogue rouge corail souriante sur dégradé bleu turquoise → bleu profond. Zone de protection ≈ hauteur du sourire, jamais recoloré hors rouge corail, jamais sur fond à faible contraste ou chargé. Taille mini : 32px icône / 96px signature complète.
- **Accessibilité (§07 PDF)** : contraste ≥4.5:1 texte courant / ≥3:1 grand texte ; zones tactiles ≥44×44pt iOS / 48×48dp Android (voir `minHeight: 44` + `hitSlop` sur les boutons/liens compacts) ; prévoir repos/pressé/focus/sélectionné/désactivé/erreur ; jamais transmettre une info par la seule couleur ; noms explicites pour lecteurs d'écran.

### Système visuel (icônes, élévation, teintes)

Ajouté en session pour donner du relief/repérage visuel à l'interface (au-delà des couleurs/typo de la charte, déjà conformes) :

- **Icônes** : `@expo/vector-icons` (Ionicons), via [src/components/icon-chip.tsx](src/components/icon-chip.tsx) — pastille ronde colorée (`variant`: `primary` fond bleu plein/icône blanche, `turquoise` fond teinté clair/icône turquoise foncé, `coral` fond teinté clair/icône corail). **Piège rencontré une fois** : ne jamais utiliser `theme.background` comme couleur d'icône sur un fond `primary` — `background` vaut noir en thème sombre, l'icône blanche doit être `Palette.white` fixe. Les icônes par module/catégorie sont data-driven dans [src/constants/modules.ts](src/constants/modules.ts) et [src/constants/annuaire.ts](src/constants/annuaire.ts) (`icon`/`ANNUAIRE_CATEGORY_ICON`), pas codées en dur dans les composants.
- **Teintes atténuées** (`turquoiseTint`/`turquoiseTintText`/`coralTint` dans `Colors`) : fonds clairs + texte coloré foncé pour badges/chips/puces, distincts des couleurs de marque pleines (`turquoise`/`accent`) qui restent réservées aux éléments qui ont besoin d'un vrai contraste fort (ex. teinte du logo, indicateurs).
- **Cartes élevées** : fond `background` (blanc/noir) + bordure 1px `cardBorder` + ombre `CardShadow` (`src/constants/theme.ts`), remplace l'ancien remplissage plat `backgroundElement` sur `ModuleCard`/`AnnuaireEntryCard`/la carte compte de Profil.
- **Profil** restructuré en liste groupée façon Réglages ([src/components/list-row.tsx](src/components/list-row.tsx) : icône + libellé + chevron/switch) avec avatar (initiale) ; le rouge corail y est enfin utilisé à bon escient, sur la seule action destructive (« Réinitialiser mes données locales »).
- **Annuaire** : chips de filtre par catégorie (turquoise = sélectionné) — usage exact prévu par la charte pour le turquoise (« filtres, onglets, repères actifs »).
- Contrastes vérifiés (WCAG AA) : `turquoise` illisible avec texte blanc (~1.6:1) mais excellent avec texte anthracite (~10:1) → toujours texte foncé dessus. `primary` passe largement avec texte blanc (~4.8:1) → CTA principal par défaut. `accent` est tout juste sous le seuil AA en texte blanc petite taille (~4.4:1) → réservé à un usage rare et intentionnel (ex. futures notifications/rappels du Planificateur), pas de généralisation.

## Décisions d'architecture actées

### Supabase mobile et conservation hors ligne

Supabase Auth détient les comptes mobiles. Supabase héberge également les tables personnelles
synchronisées entre appareils pour le profil, les rappels et l’avancement des démarches. Le raccordement des crédits, des forfaits et
des contenus du site aux comptes mobiles n’est pas réalisé ; aucune session PHP du site ne
doit être réutilisée comme identité mobile.

Le schéma Supabase versionné vit dans `supabase/migrations/`. La migration initiale
`202609040001_initial_mobile_data.sql` crée :

| Table                       | Clé                                          | Contenu                                                                                        |
| --------------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `mobile_profiles`           | `user_id UUID`                               | civilité, prénoms, nom de naissance, naissance, adresse, téléphone et e-mail de préremplissage |
| `mobile_reminders`          | `id UUID`, `user_id UUID`                    | titre, date, catégorie, activation des notifications, anticipation et suppression logique      |
| `mobile_procedure_progress` | `id UUID`, unicité `(user_id, procedure_id)` | étape courante, statut, valeurs du formulaire, documents cochés et suppression logique         |

Toutes les tables ont la RLS activée avec refus par défaut. Les politiques `select`, `insert`,
`update` et `delete` sont séparées et imposent `auth.uid() = user_id`. Le rôle `anon` n'a aucun
droit sur ces tables. `user_id` n'a pas encore de FK vers `auth.users` pour une raison
historique : un JWT tiers avait été envisagé. L'identité mobile retenue est désormais
Supabase Auth. Avant d'ajouter la FK, vérifier les éventuels propriétaires orphelins
et adapter les fixtures des tests ; ne pas supprimer automatiquement de données.

La comparaison du schéma local du site et des migrations mobiles est consignée dans
[supabase/SCHEMA_AUDIT.md](supabase/SCHEMA_AUDIT.md). L'inspection du 5 septembre 2026
était en lecture seule, sans accès à la base ni au serveur du site. Les ajouts proposés
ne sont pas encore créés. Ne pas confondre les dossiers clients `procedures` du site
avec le catalogue de démarches embarqué dans le mobile.

Le client mobile utilise `EXPO_PUBLIC_SUPABASE_URL` et
`EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. La clé publishable est conçue pour être exposée dans le
bundle ; aucune clé `service_role`, `sb_secret_...` ou secret de signature JWT ne doit entrer dans
le dépôt, `.env.local`, EAS ou `app.config.ts`.

Les tests pgTAP vivent dans `supabase/tests/database/initial_mobile_data.test.sql` et couvrent,
pour chacune des trois tables, une lecture autorisée et une insertion refusée pour un autre
utilisateur.

La migration `202609040002_restrict_rls_helper.sql` retire à `PUBLIC`, `anon` et `authenticated`
le droit d'exécuter la fonction administrative `public.rls_auto_enable()`. Cette fonction est
`SECURITY DEFINER` et ne doit jamais être appelable via `/rest/v1/rpc`; conserver cette révocation
si la fonction est recréée ou modifiée depuis le tableau de bord Supabase.

La table technique `sync_internal._sync_outbox` n'est pas une donnée applicative et n'est pas
exposée par la Data API. La migration `202609040003_explicitly_deny_sync_outbox.sql` lui ajoute
néanmoins quatre politiques explicites refusant `select`, `insert`, `update` et `delete` à `anon`
et `authenticated`. Le backend privilégié conserve son accès par contournement RLS ; ne jamais
ouvrir cette table au client mobile.

Côté appareil natif, `expo-sqlite` porte la copie immédiate et persistante. La table locale
`mobile_queue` garde une opération par donnée tant qu'elle n'a pas été acceptée par
Supabase. `expo-secure-store` est réservé aux sessions et réglages de sécurité, pas
au stockage métier. Les copies locales sont cloisonnées par identifiant utilisateur.

Le moteur est dans `src/lib/sync-engine.ts`, l'adaptateur Supabase dans `sync-remote.ts`
et le stockage dans `sync-store.native.ts` (SQLite) / `sync-store.ts` (localStorage web).
Les anciennes tables locales sont copiées une seule fois, sans effacer les originaux.
`mobile_cache` contient les données lues par les écrans ; `mobile_queue` les changements
non confirmés. Un acquittement ne retire que la révision effectivement envoyée.

`SyncProvider` lance un cycle après connexion, retour au premier plan, modification locale
(délai 700 ms) et toutes les 15 secondes au premier plan. Sur le web, l'événement `online`
déclenche aussi un cycle. Pas de tâche garantie en arrière-plan ni d'exécution app fermée.
Un cycle envoie les changements, puis relit les trois tables par pages de 500 lignes.
Les suppressions distantes sont répercutées ; un élément en attente locale est protégé.
Un changement de compte annule le cycle ; toutes les requêtes filtrent `user_id`.

Conflits entre appareils : la dernière écriture reçue par Supabase gagne pour un même
élément, sans fusion champ par champ entre appareils. Un appareil hors ligne peut donc
remplacer une version distante en envoyant sa modification ; ce choix est explicite.
L'annuaire et les démarches suivies par l'équipe sont lus depuis l'API PHP. Le catalogue de
formulaires guidés reste embarqué et son avancement personnel reste synchronisé.

Validation locale : `pnpm test:sync` (Node >= 22.13, SQLite réel via `node:sqlite`, transport
réseau simulé). Vérification du contrat distant :
`supabase/tests/synchronization.sql`, transaction avec données fictives et ROLLBACK.

- **Persistance** : comptes et sessions dans Supabase Auth ; données métier locales dans SQLite en natif, avec synchronisation bidirectionnelle des profils, rappels et avancements vers Supabase.
- **Authentification** : Supabase Auth, stockage de session via `expo-secure-store` en natif et `localStorage` en web. Le renouvellement suit l’état actif de l’application. Les inscriptions demandent une confirmation par e-mail lorsque le projet Supabase l’exige.
- **API PHP mobile** : `src/lib/api.ts` centralise le jeton Bearer du compte unifié et les routes explicitement ouvertes au mobile. Ne jamais appeler une autre route du site.
- **Le jeton vit dans le Keychain / Keystore** ([src/lib/supabase.ts](src/lib/supabase.ts)), jamais dans un stockage en clair sur natif. Repli `localStorage` sur web, moins sûr, comme partout ailleurs.
- **Quatre écrans publics, un callback technique public, services protégés** — décalque de la structure du site :

  | Route mobile                     | Fichier                                               | Équivalent site                   |
  | -------------------------------- | ----------------------------------------------------- | --------------------------------- |
  | `/`                              | [src/app/index.tsx](src/app/index.tsx)                | `/` `LandingPage.tsx`             |
  | `/a-propos`                      | [src/app/a-propos.tsx](src/app/a-propos.tsx)          | _(nouveau, contenu issu du CDC)_  |
  | `/connexion`                     | [src/app/connexion.tsx](src/app/connexion.tsx)        | `/connexion` `LoginPage.tsx`      |
  | `/inscription`                   | [src/app/inscription.tsx](src/app/inscription.tsx)    | `/inscription` `RegisterPage.tsx` |
  | `/accueil` + onglets, `/credits` | `src/app/(tabs)/`, [credits.tsx](src/app/credits.tsx) | `/espace/*`                       |

- **Le gardiennage passe par `Stack.Protected`** ([src/app/_layout.tsx](src/app/_layout.tsx)), mécanisme officiel d'Expo Router (doc « Authentication »). `guard={!isAuthenticated}` / `guard={isAuthenticated}` : quand la session bascule, Expo Router redirige seul. **Ne pas remplacer par un `router.replace` dans un effect** — les effects ne s'exécutent pas au rendu serveur web, la page ressortirait vide. Aucun écran de connexion ne navigue à la main après un succès.
- ⚠️ **`/` appartient à la zone publique, l'accueil de l'app est `/accueil`** (`(tabs)/accueil.tsx`). Deux fichiers ne peuvent pas revendiquer `/`. Le trigger `NativeTabs` et la barre web ([app-tabs.tsx](src/components/app-tabs.tsx), [app-tabs.web.tsx](src/components/app-tabs.web.tsx)) pointent sur `accueil` — les trois doivent rester cohérents.
- **Crédits et forfaits** : `/credits` lit le solde, le forfait et l'historique de `credits.php`,
  puis affiche l'estimation `remaining_questions` de `ai/quota.php`. Une panne de cette estimation
  ne doit pas masquer le solde ni l'historique. Aucun achat intégré n'est proposé.
- ⚠️ **Historique, à ne pas rétablir par erreur** : jusqu'au 2026-09-03 l'app fonctionnait en local pur, sans backend, avec un code PIN optionnel et la règle « ne verrouille JAMAIS au lancement » au nom de l'accessibilité du public en illectronisme (CDC §1-2). Olivier a tranché pour le compte obligatoire aligné sur le site. Le compromis d'accessibilité qui subsiste : `/` et `/a-propos` expliquent le service avant toute création de compte, et l'inscription est courte et annulable à tout moment. La biométrie est désormais un verrou local optionnel de l’espace connecté, distinct de l’identité Supabase.
- **Session et affichage** : `AuthProvider` restaure la session Supabase. La zone publique reste rendue sans attendre une requête réseau. Sur natif, une session restaurée ne donne accès aux écrans privés qu’après lecture du réglage biométrique et, si celui-ci est activé, déverrouillage.

## Publication : builds, envoi aux stores et mises à jour OTA

Un seul workflow, [`.eas/workflows/production-builds.yml`](.eas/workflows/production-builds.yml),
déclenché par un **push sur `main`** (le travail courant se fait sur `develop`). Il prend l'un ou
l'autre chemin selon le **message de commit** :

| message de commit | ce qui se passe                                                                                                |
| ----------------- | -------------------------------------------------------------------------------------------------------------- |
| sans `[OTA]`      | builds iOS + Android en profil `production`, puis envoi vers TestFlight et la piste **interne** de Google Play |
| avec `[OTA]`      | `eas update` sur le canal `production`, sans aucun build                                                       |

Le déclencheur est le message de commit et non une branche, parce que la question n'est pas
« quel code » mais « ce changement touche-t-il le natif » — seule la personne qui écrit le commit
le sait, et elle le sait au moment de l'écrire.

⚠️ **Le marqueur doit OUVRIR le message**, pas y apparaître : la condition est `startsWith`, pas
`contains`. `github.commit_message` contient le message entier, corps compris — avec `contains`,
un commit qui se contente de _mentionner_ `[OTA]`, ne serait-ce que pour l'expliquer, saute les
builds et publie une mise à jour. C'est arrivé au commit qui a introduit ce workflow : son corps
décrivait les deux chemins, le mot a suffi.

⚠️ **`runtimeVersion` est en politique `fingerprint`**, pas `appVersion`. EAS calcule une empreinte
des dépendances natives et de la configuration : une mise à jour OTA n'atteint que les binaires
réellement compatibles. Conséquence à connaître — un commit `[OTA]` qui ajoute une dépendance
native, modifie un plugin de configuration ou monte de SDK **publie une mise à jour que personne
ne reçoit**, en silence, jusqu'au prochain build. C'est délibérément un silence plutôt qu'un
plantage : avec `appVersion`, ce même commit aurait livré du JavaScript à un binaire dépourvu du
code natif correspondant, et l'application se serait fermée au démarrage chez l'usager.

⚠️ **Les builds antérieurs au 5 septembre 2026 ne recevront jamais d'OTA** : ils ont été produits
sans canal ni `runtimeVersion`. Le premier build fait après cette configuration est celui qui
ouvre la voie ; ceux d'avant ne peuvent être mis à jour que par un nouveau binaire.

**Le canal vit dans `eas.json`** (`channel: "production"` sur le profil de build), pas dans
`app.config.ts` : un même code doit pouvoir alimenter `production` et `preview` selon le profil.

### Réception des mises à jour OTA

`expo-updates` fait le gros du travail seul : au lancement, l'application interroge le serveur,
télécharge en tâche de fond et applique **au démarrage suivant**. Sans une ligne de code, une
mise à jour arrive donc — à la deuxième ouverture.

`UpdateBanner` (monté dans le layout racine) ajoute deux choses : une vérification à chaque
retour au premier plan, pour attraper une mise à jour publiée pendant la session, et un bandeau
qui propose de redémarrer tout de suite.

⚠️ **Rien ne recharge l'application automatiquement, et c'est délibéré.** « Recharger au retour
d'arrière-plan » paraît un moment sûr : il ne l'est pas. Quelqu'un qui s'inscrit quitte
l'application pour aller chercher le lien de confirmation dans sa boîte mail, puis revient — un
rechargement à cet instant lui ferait tout ressaisir, dans le parcours le plus fragile de
l'application. Seule l'application du changement demande un geste ; la vérification, elle, est
automatique parce qu'elle ne casse rien.

`Updates.isEnabled` garde la vérification : il est faux en développement et dans Expo Go, sans
quoi chaque passage au premier plan lèverait une erreur pendant le développement. Un échec de
vérification est avalé en silence — sur une connexion faible, une mise à jour qui tarde ne vaut
pas un message d'erreur.

⚠️ **`checkAutomatically` et `fallbackToCacheTimeout` sont laissés à leurs valeurs par défaut**
(`ON_LOAD`, `0`), qui sont les bonnes : ne jamais bloquer le démarrage, ce qui compte sur les
connexions faibles visées par le projet. Les rendre explicites dans `app.config.ts` serait plus
lisible, **mais déplacerait l'empreinte** et couperait la livraison OTA aux binaires en
circulation. À faire au prochain build réel, pas dans une mise à jour.

⚠️ **Ce mécanisme ne s'installe pas rétroactivement** : les binaires qui ne l'ont pas encore ne
peuvent l'obtenir qu'en recevant d'abord la mise à jour qui le contient, donc au démarrage
suivant. Le premier bandeau n'apparaîtra qu'à la mise à jour d'après.

### Variables d'environnement : `.env.local` ne suit pas dans les builds

⚠️ **`EXPO_PUBLIC_SUPABASE_URL` et `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` doivent exister côté
EAS, pas seulement dans `.env.local`.** Ce fichier est gitignoré : il n'est jamais envoyé aux
serveurs de build. Les deux variables valaient donc `undefined` dans le bundle compilé,
`isSupabaseConfigured` était faux, et l'application livrée affichait « La connexion n'est pas
encore configurée dans cette application ». Invisible en développement, où `.env.local` est là.

Elles sont déclarées dans les environnements `production` et `preview` du projet EAS
(`eas env:list --environment production`), en visibilité **plaintext** : elles sont inlinées dans
le bundle JavaScript de toute façon, et la clé publishable est conçue pour être publique. Une
visibilité `secret` les rendrait illisibles au moment du bundling, donc inutilisables.

Les profils de `eas.json` déclarent l'environnement à charger (`"environment": "production"`), et
le job `update` du workflow aussi — sans quoi une mise à jour OTA reconstruirait le bundle **sans**
ces variables et réintroduirait la panne qu'elle est censée corriger.

⚠️ **Un changement de variable d'environnement ne se rattrape pas toujours par un OTA.** La
politique `fingerprint` recalcule le runtime à partir, entre autres, de `eas.json` et de
`.gitignore` : les modifier déplace l'empreinte, et l'OTA ne rejoint plus les binaires déjà
distribués. Vérifier avant de choisir :

```bash
eas fingerprint:compare --build-id <id> --environment production
```

S'il annonce un écart, c'est un build qu'il faut, pas une mise à jour.

### Ce que la soumission automatique exige, et qui ne s'automatise pas

- ✅ **Premiers dépôts manuels faits sur les deux stores le 5 septembre 2026.** Google Play refuse
  son API tant qu'un premier AAB n'a pas été déposé à la main dans la Play Console : ce verrou est
  levé, il n'y a pas à y revenir. Le mentionner ici parce qu'un `submit_android` en échec ferait
  sinon suspecter ce point en premier, à tort.
- **Une clé de compte de service Google** doit être enregistrée côté EAS (`eas credentials -p android`).
  Elle ne doit jamais entrer dans le dépôt — même règle que les secrets Supabase.
- ⚠️ **Une clé d'API App Store Connect doit exister côté EAS — c'est ce qui a fait échouer le
  premier envoi iOS**, le 5 septembre 2026. Le build réussissait, l'`.ipa` se téléchargeait,
  l'identifiant de lot était bien lu, et l'étape `prepare_asc_api_key` s'arrêtait sur
  « eas-cli failed to resolve submission config ». Un workflow ne peut pas créer cette clé : il
  faut la déclarer une fois, en interactif, depuis un poste connecté au compte Apple :

  ```bash
  eas submit --platform ios --latest    # crée la clé si absente, ET envoie le dernier build
  # ou, sans rien envoyer :
  eas credentials -p ios                # → App Store Connect API Key → Set up
  ```

  Les deux jobs d'envoi portent `EXPO_DEBUG: '1'` : sans lui, le message d'échec ne dit ni quelle
  clé manque ni pourquoi, et EAS invite lui-même à l'activer.

- `ascAppId` vaut **`6808865116`** (identifiant Apple de la fiche, relevé dans App Store Connect).
  L'UGS `AAVIE-IOS-001` et l'identifiant de lot `com.aavie.app` n'ont pas leur place ici.

⚠️ **iOS ne « soumet » pas à la revue.** `eas submit` dépose le binaire sur App Store Connect,
donc dans TestFlight. Le passage en revue reste un geste manuel — c'est voulu, et c'est ce qui
évite qu'un push sur `main` déclenche une publication publique.

La piste Android est **`internal`** délibérément : le build atteint les testeurs internes en
quelques minutes sans revue Google, et la promotion vers `production` reste un geste manuel. Un
`track: "production"` ferait de chaque push sur `main` une mise en ligne pour tous les usagers,
avec un retour arrière qui se compte en heures.

## Hygiène du dépôt : `.gitignore` et `expo doctor`

**`.expo/` est ignoré en bloc**, et `expo doctor` en fait une vérification. Il ne regarde pas si
le contenu machine-spécifique est couvert au cas par cas : il exige que le dossier entier soit
ignoré, et échoue sinon. Une couverture partielle — ignorer `prebuild`, `web`, `cache` et
`devices.json` un par un — le fait échouer même quand elle paraît complète, et laissait en fait
passer `.expo/dev` et `.expo/settings.json`.

⚠️ **Ne pas re-versionner `.expo/types/router.d.ts`.** Il l'a été pour que `pnpm typecheck`
fonctionne sur un clone neuf, `tsconfig.json` incluant `.expo/types/**/*.ts`. Vérifié le
5 septembre 2026 en le retirant : le typecheck passe sans lui. Il ne servait qu'à durcir le
typage des routes en intégration, au prix d'un fichier généré à recommiter à chaque changement
de route — et qui dérivait déjà. Une vérification qui échoue en permanence coûte plus cher que
ce qu'elle rapporte : elle masque les alertes suivantes.

**Les identifiants de stores sont ignorés par motif** : `*.p8`, `*.p12`, `*.mobileprovision`,
`*.keystore`, `*.jks`, `google-services.json`, `GoogleService-Info.plist`, `*service-account*.json`,
`play-store-*.json`, `aavie-*.json`, et le dossier `/secrets/`.

⚠️ **Google ne nomme pas ses clés d'après leur usage.** Le JSON téléchargé depuis Google Cloud
s'appelle `<id-du-projet>-<empreinte>.json` — par exemple `aavie-507723-bd7cf453bef0.json`. Aucun
motif du genre `*service-account*.json` ne l'attrape. Constaté sur une clé réellement posée à la
racine du projet, que `git status` proposait de commiter. D'où `aavie-*.json`, et surtout
`/secrets/` : un dossier ignoré en bloc évite d'avoir à deviner le prochain nom.

Une clé téléversée dans EAS n'a plus aucune raison de rester sur le disque — EAS en conserve la
copie qui sert aux envois automatiques. La supprimer vaut mieux que la ranger.

## Notes de conception

- Toute nouvelle fonctionnalité doit être pensée accessibilité-first (voir section ci-dessus), pas ajoutée après coup.
- Le projet vise l'autonomisation de l'utilisateur, pas la dépendance : privilégier des parcours pédagogiques (tutoriels, explications) plutôt que des raccourcis qui masquent la démarche administrative réelle.
- État actuel du dépôt (2026-09-05) :
  - **Compte mobile Supabase** : inscription, connexion, restauration de session et déconnexion via Supabase Auth. Aucun compte partagé automatiquement avec le site.
  - **Zone publique routée** : `/` (accueil), `/a-propos`, `/connexion`, `/inscription`. La route technique `/auth/callback` reste publique ; les services sont derrière `Stack.Protected`.
  - **Crédits** : solde, forfait et historique réels depuis l'API PHP du site.
  - **Annuaire administratif** ([src/app/(tabs)/annuaire.tsx](<src/app/(tabs)/annuaire.tsx>)) : lit `contacts.php`. Aucun repli embarqué ne remplace silencieusement les données publiées.
  - **Planificateur et Notifications** ([planificateur.tsx](src/app/planificateur.tsx), [notifications.tsx](src/app/notifications.tsx)) : écrans réels ; rappels persistés dans SQLite et synchronisés avec Supabase. ⚠️ **Aucune notification n'est réellement planifiée** : `expo-notifications` n'est pas installé, l'écran ne fait que lister.
  - **Assistant démarches** ([src/app/demarche/](src/app/demarche/)) : assistant pas-à-pas avec préremplissage, mais **sans IA** — 351 lignes de démarches en dur dans [src/constants/procedures.ts](src/constants/procedures.ts). Le vrai assistant IA (`ai/chat.php`, facturé en crédits) n'est pas branché.
  - **Profil civil** ([user-profile-context.tsx](src/context/user-profile-context.tsx)) : persisté dans SQLite et synchronisé avec `mobile_profiles` dans Supabase.
  - L’aide rédactionnelle a fusionné avec l'assistant et a été retirée des services.
  - L'assistant, le coffre-fort cloud, les catalogues, les démarches suivies et le support sont fournis par l'API PHP. L'interface mobile est localisée via `LocaleProvider` ; les contenus publiés par l'API ne sont pas traduits côté client.
  - Composants de démo du starter Expo (hint-row, collapsible, web-badge, external-link, l'export `AnimatedIcon` inutilisé) supprimés — plus aucune trace de l'app Expo par défaut dans `src/`.

## Authentification unifiée avec le site — branchée le 11 octobre 2026

✅ **`auth-context.tsx` appelle désormais `signInWithSite()`** pour toute connexion par mot de
passe (formulaire classique et identifiants mémorisés par biométrie, les deux passent par le même
`signIn()` du contexte) — un seul point de bascule, pas deux écrans à maintenir en parallèle.
`signOut()` efface aussi la session de ce mécanisme. Au démarrage, `restoreSiteSession()` reprend
une session déjà ouverte et `watchSiteSessionLifecycle()` tient le calendrier de renouvellement en
veille pendant que l'application est en arrière-plan.

✅ **L'inscription (`inscription.tsx`) est unifiée aussi, depuis le même jour.** `register()`
appelle `mobile-register.php` (copie côté site de `register.php` pour un appelant sans session) :
le compte créé est celui du site, jamais un compte Supabase Auth. Les identifiants des documents
légaux ACTIFS sont lus sur `/legal.php` (`src/lib/legal.ts`, `fetchActiveConsentDocuments()`) au
montage de l'écran ; la case de consentement reste la même, mais ce qui est transmis au serveur
change : des identifiants de version, pas un simple horodatage — la vraie preuve vit dans
`user_consents` côté site, pas dans des métadonnées Supabase.

⚠️ **La confirmation d'e-mail ouvre un navigateur, pas l'application.** Le lien envoyé est celui
du site (`EmailVerification`, déjà existant), pas l'ancien rebond Supabase PKCE
(`public/app/auth/`) : rien ne ramène automatiquement dans l'application après confirmation,
l'écran l'annonce (« Revenez dans l'application pour vous connecter »). Un vrai rebond équivalent
reste à construire si cette limite se révèle gênante en usage réel — pas fait ici.

**Ce que ça prépare** : au lieu d'un compte Supabase Auth avec son propre mot de passe (copié
depuis le site à la création, puis maintenu en phase par une synchronisation à sens unique — voir
« Mot de passe commun »), le mobile se connecterait directement auprès du site
(`POST https://aavieapp.com/api/mobile-auth.php`), qui vérifie le mot de passe et signe un jeton
que Supabase accepte comme s'il venait de son propre système d'identité. Un seul mot de passe,
qui ne vit qu'au site. Détail complet côté serveur : `CLAUDE.md` du dépôt `site_aavie`,
section « Authentification mobile unifiée ».

- **`signInWithSite(email, password)`** : appelle `mobile-auth.php` (réutilise `apiFetch` de
  `src/lib/api.ts`, déjà prévu pour ce jour — voir son commentaire), puis pose la paire reçue
  dans la session Supabase via `supabase.auth.setSession()`.
- **Calendrier de renouvellement indépendant de `supabase-js`** : le jeton de renouvellement
  renvoyé par le site n'est pas un jeton GoTrue — l'`autoRefreshToken` de `supabase-js` ne peut
  pas s'en servir et échouerait silencieusement à l'approche de l'expiration (1 h).
  `refreshSiteSession()` est donc programmée à part (5 minutes avant expiration), suspendue
  pendant que l'application est en arrière-plan (`watchSiteSessionLifecycle()`, même principe que
  `SyncProvider`), et reprise au retour au premier plan.
- **Panne réseau distinguée d'un rejet** : une coupure réseau garde la session (on réessaiera),
  un jeton de renouvellement refusé (expiré, déjà utilisé, ou service désactivé côté site) la
  referme — `signOutSite()` + `supabase.auth.signOut({scope: 'local'})`.
- Testé (`pnpm test:site-auth`, 13 vérifications) avec `./api` et `./supabase` simulés — aucun
  appel réseau réel, aucun compte Supabase ou site réel impliqué.

### Vérifié en production le 11 octobre 2026, avant la bascule

Un compte GoTrue « coquille » (sans mot de passe, voir le CLAUDE.md du site, « provisionGoTrueUser »)
est nécessaire pour que `supabase.auth.setSession()` accepte le jeton — `GET /auth/v1/user`, que
`supabase-js` appelle lui-même à chaque connexion, refuse sinon un `sub` sans ligne `auth.users`
(`403 user_not_found`). Avec le correctif : connexion simple, connexion répétée du même compte
(même identifiant repris, pas de second compte créé), `/auth/v1/user` répond 200 après coup,
aucun mot de passe utilisable chez Supabase pour ce compte. Comptes de test créés puis supprimés
des deux côtés (site et Supabase) à chaque vérification.

## Modules fonctionnels — raccordement API du 6 novembre 2026

Le mobile utilise deux sources clairement séparées : Supabase + SQLite pour le profil, le budget,
le planificateur et leur synchronisation ; l'API PHP du site pour l'assistant, les crédits, la
veille, les ressources, l'annuaire, les démarches d'équipe, le support et le coffre-fort. Le jeton
Bearer du compte unifié est ajouté par `apiFetch`. Aucune clé `service_role` ni clé d'IA n'entre
dans le bundle.

L'Assistant est le deuxième onglet connecté, après l'Accueil. ⚠️ C'est un onglet, pas un écran empilé : pas de bouton retour (un `router.back()` depuis un onglet n'a rien vers quoi revenir, erreur `GO_BACK`). La liste des conversations vit dans le groupe
`(tabs)` ; les routes `/assistant/nouvelle` et `/assistant/[id]` ouvrent le même fil plein écran.
Avant un envoi, `ai/quota.php` fournit le coût maximal et le nombre estimé de questions restantes.
Les PDF et images sont choisis par le sélecteur système au moment de l'action, limités à 4 Mo et
envoyés en base64 à `ai/chat.php`. Une action proposée n'est jamais exécutée à la lecture : seuls
les boutons Confirmer/Annuler appellent `ai/tool-confirm.php`. Une réponse `truncated` propose une
suite explicitement facturée comme une nouvelle question.

Les retours d'interface partagés restent sobres : `LoadingState` affiche un squelette statique,
les `PrimaryButton` produisent un retour de sélection via `expo-haptics`, et les transitions du
routeur ainsi que l'animation de démarrage respectent la préférence système `reduceMotion`.
`expo-haptics` est importé à la demande : un ancien development build qui ne l'embarque pas ne
doit jamais empêcher l'action. La barre d'état suit le thème et les écrans conservent leurs zones
sûres. Après création d'une demande de support, le détail affiche une confirmation non bloquante.

Migrations `202609200002` à `202609200006`, tests pgTAP `supabase/tests/database/mobile_modules.test.sql`, jeu fictif local `supabase/seed.sql` (jamais envoyé au projet distant).

| Module      | Route                                                  | Tables Supabase                                                                         | Écriture mobile                                                     | Hors ligne                                   |
| ----------- | ------------------------------------------------------ | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | -------------------------------------------- |
| Budget      | `/budget`                                              | `mobile_budget_entries`                                                                 | oui (RLS propriétaire)                                              | oui, via le moteur de sync (entité `budget`) |
| Support     | `/support`, `/support/nouvelle`, `/support/[id]`       | API `support-tickets.php`, `support-ticket.php`                                          | ouvrir, répondre                                                    | non                                          |
| Veille      | `/veille-reglementaire`, `…/[id]`                      | API `news.php`                                                                           | lecture seule                                                       | non                                          |
| Ressources  | `/ressources`, `/ressource/[id]`                       | API `resources.php`                                                                      | lecture seule                                                       | non                                          |
| Annuaire    | `/annuaire`                                            | API `contacts.php`                                                                       | lecture seule                                                       | non                                          |
| Manuel      | `/manuel-utilisateur`, `…/[id]`                        | généré depuis `site_aavie/src/i18n/*` (`manual`)                                         | aucune ; contenu embarqué                                           | oui                                          |
| Coffre-fort | `/coffre-fort`                                         | API documents/dossiers + cloud Google Drive/OneDrive                                    | dépôt, téléchargement, déplacement, suppression                     | non                                          |
| Assistant   | `/assistant`, `/assistant/nouvelle`, `/assistant/[id]` | API `ai/*.php`                                                                           | questions et actions uniquement par les routes contrôlées           | non                                          |

⚠️ **`mobile_budget_entries` existait déjà en production** : le site l'a créée (schéma v2) sans qu'elle soit versionnée ici. La migration `…0002` en est la copie fidèle et idempotente. Elle doit rester alignée avec le registre du site (`SupabaseEntities`).

⚠️ **Contrat fermé** : seules les routes listées dans `MobileAuth::BEARER_ROUTES` acceptent le jeton
mobile. Le coffre-fort exige un cloud connecté ; le `409` de `documents.php` sans connexion est un
état normal. La connexion OAuth se fait dans le navigateur sur le site, jamais dans l'application.

- **Données distantes validées à la lecture** (`remote-values.ts`, `mapXxx`) : une ligne invalide est écartée, jamais affichée à moitié. Les liens ne sont ouverts que s'ils sont en `https:` (`safeExternalUrl`) ; les numéros doivent être composables (`safePhoneNumber`). La recherche assainit le motif (`toIlikePattern`) : virgule et parenthèse d'un filtre `or(...)` PostgREST ne doivent pas venir de l'usager.
- **Manuel** : `scripts/generate-mobile-i18n.cjs` lit les neuf fiches et les cinq langues du manuel du site, puis produit `site-manual.generated.ts`. Le site reste la source éditoriale ; relancer le générateur après toute modification de son manuel. Les tables Supabase historiques peuvent rester vides et ne sont plus lues par le mobile.
- **Contenu Markdown** (ressources, manuel) : `simple-markdown.ts` + `RichText`, en composants natifs — jamais du HTML, donc rien à assainir. Aucune dépendance ajoutée.
- **Socle commun** : `useRemoteList` (pagination par page + ligne témoin, tirer-pour-rafraîchir, délai maximal 15 s, annulation), `useRemoteResource`, `screen-state.tsx` (chargement / erreur / vide), `StackScreen`, `FilterChips`, `SearchField`. L'état « chargement » est **dérivé** du critère de requête (la règle React `set-state-in-effect` interdit de le réinitialiser dans un effet).
- **Budget : graphiques et exports** (9 décembre 2026, PDF le même jour, même contenu que le site) : période « Cette année » en plus du mois et du mois dernier ; colonnes recettes / dépenses sur 12 mois (`BudgetCharts`, des `View`, aucune bibliothèque — toucher une colonne affiche son détail) ; montants par catégorie, dépenses ou recettes. Calculs dans `lib/budget.ts` (`monthlyTotals`, `categoryTotals`, `trendEndMonth`), partagés entre écran et exports.
  - **Exports Excel et CSV de la période** (`lib/budget-export.ts`), sans dépendance : le `.xlsx` est écrit à la main (ZIP « stored » + CRC32, SpreadsheetML, textes en `inlineStr`, donc jamais de formule ; dates et montants typés). Trois feuilles : résumé avec les 12 mois, opérations, catégories. Partage par `expo-sharing` sur téléphone (`share-file.ts`), téléchargement sur le web (`share-file.web.ts`). Les deux modules natifs sont déjà dans le build 10 : livrable par `[OTA]`.
  - **Bilan PDF** (`lib/budget-pdf.ts`, bouton « Bilan PDF ») : A4, résumé, colonnes et tableau des 12 mois, catégories avec barres, opérations (en-tête répété à chaque page, libellés trop longs raccourcis par « … »), numéro de page. ⚠️ **Écrit à la main, sans `expo-print`** (module natif = nouveau build des stores) : polices standard Helvetica / Helvetica-Bold en `WinAnsiEncoding`, largeurs figées dans le fichier (métriques AFM) pour aligner les montants. Fichier en ASCII pur, octets hors ASCII en octal. Un caractère hors WinAnsi devient « ? » ; les espaces fines et le signe moins d'`Intl` sont remplacés avant.
  - ⚠️ **Chiffre d'affaires et récurrence n'apparaissent pas** : `counts_as_revenue` et `recurrence` ne sont pas synchronisés vers Supabase (choix du site).
  - Testé : `pnpm test:modules` (12 mois, catégories, CSV, archive ZIP relue entrée par entrée avec CRC ; PDF : table xref, longueurs de flux, échappements, pagination), classeur relu par openpyxl, PDF lu par poppler (`pdfinfo`, `pdftotext`, `pdftoppm`), écran vérifié sur le web avec Playwright (session factice, tout le réseau intercepté).
- **Support** : le serveur choisit l'identifiant, le statut et la priorité. Le mobile peut ouvrir une demande et répondre, mais ne peut pas la clore car cette méthode n'est pas ouverte au jeton mobile.
- **Navigation** : ordre Assistant → Support ; Planificateur → Budget → Coffre-fort ; Veille → Ressources → Annuaire → Manuel. Le sidebar tablette et l'écran Services dérivent tous deux de `SERVICE_GROUPS`.

Tests : `pnpm test:modules` (logique pure, mapping de sync du budget, construction des requêtes, idempotence du support), en plus de `test:sync`, `test:router`, `test:lifecycle`. Les tests SQL exigent Docker : `supabase test db`.

## Consentement RGPD et textes légaux — 10 octobre 2026

Audit du 10 octobre 2026 (voir historique de conversation) : l'inscription mobile ne liait aucun
des quatre textes légaux du site et ne traçait aucun consentement, alors que le site l'exige
depuis l'inscription. Corrigé (`src/constants/legal.ts`, `inscription.tsx`, `auth-context.tsx`) :

- **Case obligatoire** avant la création du compte, avec liens vers les écrans natifs de la
  politique de confidentialité et des conditions d'utilisation — même périmètre que
  `register.php`, qui n'exige pas les CGV (achat non encore possible depuis l'application).
  Ces écrans lisent les versions actives depuis `GET /legal.php` et rendent leur Markdown avec
  `RichText`; le navigateur n'est plus ouvert.
- **Preuve côté site** : l'inscription lit les identifiants actifs via `legal.php`, puis
  `mobile-register.php` les revalide avant d'écrire le consentement dans MySQL. Le client ne peut
  donc ni accepter une ancienne version ni inventer un identifiant de document.
- **Les quatre textes restent accessibles après l'inscription** : section « Vie privée et
  mentions légales » dans Mon compte (`profil/index.tsx`), avec une route native distincte pour
  chaque document (`/legal/[type]`). La version et la date d'entrée en vigueur sont affichées.
- **Langue** : le profil montre une seule ligne de préférence avec la valeur active. Le choix des
  cinq langues vit dans `/profil/langue`, sous forme de liste radio accessible ; il s'applique et
  se persiste immédiatement comme auparavant.

⚠️ Reste hors périmètre de ce correctif (voir l'audit complet) : aucun service IA, aucun
coffre-fort, aucun forfait/crédit, aucun export ou suppression RGPD en self-service depuis
l'application — ce sont des chantiers séparés, plus lourds, listés par ordre de priorité dans
l'audit du 10 octobre.

### Correction des déclencheurs Supabase mobiles

La migration `202609050001_fix_mobile_outbox_triggers.sql` corrige les trois fonctions
`sync_internal._sync_outbox_fn_mobile_*` lorsqu’elles existent. Leur exécution sous le
rôle utilisateur faisait échouer toutes les écritures autorisées par la RLS personnelle,
car le journal technique refuse volontairement les écritures du client. Les déclencheurs
s’exécutent désormais avec les droits de leur propriétaire (`postgres` sur le projet lié),
avec `search_path` vide et sans droit d’exécution directe pour `PUBLIC`, `anon` ou
`authenticated`. Ne pas ouvrir la table `_sync_outbox` aux utilisateurs pour contourner
ce problème. Si un outil recrée ces déclencheurs, revérifier ce contrat.

### Correctif Expo Router 57.0.19 — lien initial natif

`patches/expo-router@57.0.19.patch`, déclaré dans `pnpm-workspace.yaml`, diffère la
notification du lien initial jusqu’au montage et ignore une résolution après démontage.
Le code livré appelait `onUnhandledLinking` depuis une promesse créée pendant le rendu,
ce qui déclenchait « state update on a component that hasn't mounted yet » sur Android.
Le calcul de l’état de navigation reste inchangé. Ne pas masquer cet avertissement avec
LogBox ; vérifier ce patch avant toute mise à jour d’Expo Router.
Test : `pnpm test:router` (résolution avant/après montage, démontage, URL synchrone,
rendu abandonné). Après application du patch, redémarrer Metro avec `pnpm start --clear`.

### Corrections de l’audit — 6 septembre 2026

- `use-biometric-lock.ts` porte le verrou local natif. `BiometricGate` masque les
  écrans privés et les retire de l’arbre d’accessibilité tant que le verrou est actif,
  sans démonter la navigation ni effacer les saisies. Le retour d’arrière-plan reverrouille ;
  l’état inactif masque les données sans invalider à lui seul la fenêtre biométrique iOS.
- Activation et désactivation exigent une confirmation système. Un échec ou une
  annulation conserve le réglage précédent. Le code du téléphone peut servir de repli
  système ; la déconnexion reste accessible si le déverrouillage est impossible.
  Ce réglage est propre à l’appareil et ne remplace pas Supabase Auth.
- Un changement de session ou un passage en arrière-plan invalide toute confirmation
  biométrique encore en attente. Une préférence illisible ne déverrouille pas le compte.
- Dictée : permission et démarrage protégés par gestion d’erreur, requêtes concurrentes
  interdites, résultat tardif ignoré après perte de focus/démontage/arrière-plan. Le micro
  est arrêté même lorsque la navigation conserve l’écran monté.
- Lecture à voix haute et dictée sont présentes ; elles ne constituent pas un assistant IA.
  Les modules vocaux absents d’un ancien binaire restent masqués. Aucun changement natif
  ni publication EAS n’est effectué par cette correction.

Tests de non-régression : `pnpm test:lifecycle`, en plus de `pnpm test:sync` et `pnpm test:router`. Les dialogues système Face ID/empreinte/micro restent à valider sur les appareils natifs.

### Permissions Apple / Google — 6 septembre 2026

La configuration suit https://docs.expo.dev/guides/permissions/ : les plugins ajoutent
les déclarations natives ; les API demandent l’autorisation au moment de l’usage.

| Usage        | iOS                                                                               | Android                                                 | Déclenchement                                               |
| ------------ | --------------------------------------------------------------------------------- | ------------------------------------------------------- | ----------------------------------------------------------- |
| Dictée       | `NSMicrophoneUsageDescription`, `NSSpeechRecognitionUsageDescription` en français | `RECORD_AUDIO`, visibilité du service de reconnaissance | Appui sur le micro ; lecture de l’état avant toute demande  |
| Verrou local | `NSFaceIDUsageDescription` en français                                            | `USE_BIOMETRIC`, compatibilité `USE_FINGERPRINT`        | Activation/désactivation du réglage ou bouton Déverrouiller |

`expo-speech-recognition` et `expo-local-authentication` sont déclarés dans les plugins.
La biométrie Android ne possède pas de dialogue de permission dangereuse à demander
séparément : c’est la fenêtre d’authentification système qui valide l’utilisateur.
Pour la dictée, un refus permanent propose les réglages ; une autorisation déjà accordée
ne provoque pas une nouvelle demande. Une permission en attente n’est pas poursuivie
si l’écran a été quitté. Aucun écran global ne réclame toutes les permissions au lancement.

Pas de permission caméra, photos, contacts, géolocalisation ou suivi publicitaire : ces
accès ne sont pas utilisés.
⚠️ **`NSPhotoLibraryUsageDescription` est pourtant déclarée** (`app.config.ts`) : Apple a rejeté le
build 1.0.0 (7) avec l'erreur 90683, car `expo-image` référence l'API Photos (`ph://`). L'app ne lit
pas la photothèque et ne demande aucune autorisation ; la chaîne le dit. Ne pas la retirer sans
avoir retiré ou remplacé `expo-image`. Autres API sensibles (caméra, contacts, position, suivi,
Bluetooth, santé…) : recherchées dans les modules Expo natifs, aucune référence. L’annuaire ouvre l’application Téléphone/Plans sans lire les
contacts ni la position. La lecture vocale n’utilise pas le micro. Les notifications
système ne sont pas encore implémentées : leur permission sera raccordée avec leur
programmation, pas demandée par un interrupteur sans effet.

**Nouveau build natif requis** après ce changement de configuration (profils EAS existants,
sans marqueur `[OTA]`). Ne pas confondre les permissions système et les déclarations
App Privacy / Data Safety des stores, qui doivent décrire les traitements réellement
réalisés et ne sont pas remplies automatiquement par EAS. Aucun build distant ni envoi
aux stores n’est déclenché par ces modifications.
