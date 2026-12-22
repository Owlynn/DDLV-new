# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Static website for **Donner de la Voix** — singing lessons and vocal improvisation workshops in Toulouse. Built with **Next.js 15 (App Router)**, React 19, TypeScript, and Tailwind CSS.

## Commands

```bash
npm install          # Install dependencies
npm run dev          # Start Next.js dev server on http://localhost:3000
npm run build        # Production build
npm run lint         # Lint
```

No test runner is configured.

## TODO (prochaine session)

- **Vérifier que l'invitation élève fonctionne** de bout en bout en conditions réelles (un vrai élève reçoit l'email Resend, clique le lien, arrive sur `/reset-password`, définit son mot de passe, accède à son espace).
- **Formulaire infos élève** — permettre à l'élève de renseigner nom, prénom, adresse et numéro de téléphone (probablement une nouvelle table Postgres liée à `auth.users.id`, sur le même modèle que `student_tags`).
- **Créer le blog** — page(s) publique(s) affichant les articles publiés depuis la table `posts` (aujourd'hui seul `/admin` → Blog permet de les créer/éditer, rien ne les affiche encore sur le site).
- **Créer une base de données avec les exercices** — probablement une nouvelle table Postgres + interface admin pour les gérer (nature exacte des exercices à préciser).
- **Récupérer la liste des ateliers sur BilletWeb** — via `app/api/billetweb/route.ts` (déjà utilisé par `app/ateliers/page.tsx`), à afficher/gérer quelque part dans `/admin` ou le dashboard élève.
- **Prévoir une fonction d'import des élèves par CSV** — alternative à l'invitation unitaire dans `/admin` → Élèves, pour inviter plusieurs élèves d'un coup.

## Architecture

### Page structure (App Router)

- `app/page.tsx` — homepage
- `app/ateliers/page.tsx` — stages & ateliers
- `app/impro-vocale/page.tsx` — impro vocale
- `app/cours-chant/page.tsx` — cours de chant
- `app/contact/page.tsx` — contact
- `app/newsletter/page.tsx` — newsletter
- `app/about/page.tsx` — about
- `app/offre-entreprise/page.tsx` — offre entreprise
- `app/espace-eleve/page.tsx` — espace élève (connexion + mot de passe oublié)
- `app/reset-password/page.tsx` — définir un nouveau mot de passe (lien reçu par email : reset ou invitation)
- `app/admin/page.tsx` — admin (dashboard, blog, gestion des élèves, suivi des séances, exercices, paiements, candidatures Formation Focus). L’onglet « Paiements » rend `components/PaiementsManager.tsx` (table `paiements_eleves` : une ligne par élève avec le montant total dû ; table `versements` : les paiements reçus, qui s'y soustraient ; fiche en modale pour modifier le dû et ajouter/supprimer des versements ; statut et totaux calculés ; types/helpers dans `lib/paiements.ts`, SQL dans `supabase/migrations/20261008_paiements_par_eleve.sql`, qui remplace et reprend l'ancienne table `paiements` ; les lignes survivent à la suppression du compte, `eleve_nom` garde le nom). La sidebar est déclarée dans `NAV` (même page) ; le bloc « Formation Focus » regroupe Calendrier (`components/eleve/FocusCalendrier.tsx`, partagé avec `/eleve/formation-focus/calendrier`), Préparation des séances (`components/FocusSeancesManager.tsx` ; navigation entre séances par `components/SeancesNav.tsx`, partagé avec l’espace élève : vue liste, ou calendrier (mercredis et week-ends seulement) en pleine largeur qui se réduit à gauche quand on ouvre une séance — la séance est passée en `children` —, et pour l’admin alertes des écarts entre les dates du calendrier de `lib/formation-focus.ts` et les séances enregistrées — séance manquante, sans contenu, hors calendrier ou sans date — calculées par `ecartsCalendrier` dans `lib/focus-seances.ts`), Devoirs à rendre (`DevoirsManager` limité au contexte Focus) et Candidatures. Le bloc « Réglages » est le back-office : « Étiquettes des exercices » (`components/NotionsManager.tsx`) gère la table `notions_objectifs` — création, renommage, fusion de doublons et suppression, qui mettent à jour `exercices.notions_objectifs` à la main (tableau d’ids sans clé étrangère). Listes déroulantes avec recherche : `SearchSelect` dans `components/ManagerUI.tsx`. Réservé aux comptes étiquetés `admin` ; les autres sont renvoyés vers `/eleve`.
- `/admin` → « Ateliers » (`components/AteliersManager.tsx`) — préparation des ateliers ponctuels : table `ateliers` (titre, description, date, heure de début, `deroule` jsonb = liste ordonnée d’exercices `{type:'exercice', exercice_id, duree, note?}` et de pauses `{type:'pause', libelle, duree}`, durées en minutes ; SQL dans `supabase/migrations/20261222_ateliers.sql`, avec un trigger qui retire un exercice supprimé des déroulés et la création de l’étiquette « Jeu »). Timeline verticale : horaires calculés depuis l’heure de début (`lib/ateliers.ts`), réordonnancement par glisser-déposer ou flèches, ajout d’exercices avec recherche (filtre « Jeux seulement » = exercices portant l’étiquette « Jeu » de `notions_objectifs`) et création à la volée. « Exporter en PDF » ouvre `app/admin/ateliers/[id]/pdf/page.tsx`, version A4 aux couleurs du site, à enregistrer en PDF via l’impression du navigateur.
- `app/eleve/paiements/page.tsx` — « Mes paiements » : la ligne `paiements_eleves` de l’élève (montant total, déjà réglé, reste) et ses `versements`, en lecture seule.
- `app/eleve/infos/page.tsx` — « Mes informations » : l’élève remplit sa fiche (table `eleves` : prénom, nom, téléphone ; `groupe` réservé aux admins via un trigger), types/helpers dans `lib/eleves.ts`, SQL dans `supabase/migrations/20261007_eleves.sql`. Les admins éditent les fiches depuis `/admin` → Élèves (`components/ElevesManager.tsx` : invitation, tableau comptes + fiches + étiquettes avec recherche et filtres, modale de fiche avec étiquettes et suppression). Une fiche est créée automatiquement pour chaque nouveau compte (trigger, `supabase/migrations/20261007_eleves_tous_les_comptes.sql`).
- `app/eleve/` — espace élève : `layout.tsx` (sidebar en blocs, garde de session, contexte `useStudent()` depuis `components/eleve/StudentContext.tsx`), `page.tsx` (accueil). Un bloc par contexte, déclaré dans `lib/student-pages.ts` (menu + garde d’accès par étiquette ; un admin voit tout ; un bloc sans `href` est un simple titre) : **Formation Focus** (`focus2026-2027` : `formation-focus/page.tsx` échéances et séances de l’année, `formation-focus/calendrier`, `formation-focus/videos` (« Vidéos » : lecteur YouTube + liste de la playlist à droite, `components/eleve/FocusVideos.tsx`, partagé avec `/admin` → Formation Focus → Vidéos ; id de la playlist dans `lib/formation-focus.ts` ; la liste vient de `app/api/focus-videos/route.ts` (sans clé d’API : ids lus dans la page publique de la playlist, titres via oEmbed, cache 1 h) ; chaque vidéo est reliée à la séance Focus de même date — date AAMMJJ dans le titre YouTube, date texte libre de la séance — par `lib/focus-videos.ts`, et la séance affiche ses vidéos ; `formation-focus/playlist` redirige ici), `formation-focus/co-suivi` (« Co-suivi » : `components/eleve/CoSuivi.tsx`, partagé avec `/admin` → Formation Focus → Co-suivi ; les enregistrements des devoirs rangés par devoir, que tout le groupe écoute et commente — tables `devoirs_enregistrements` (un fichier du Drive Focus attribué à un élève et à un devoir depuis `/admin` → Formation Focus → Fichiers du Drive, `components/DriveAttribution.tsx`) et `devoirs_commentaires` (`public` = visible par le groupe ; un admin peut écrire un commentaire non public, visible seulement par l’élève concerné) ; noms affichés via la fonction `focus_noms()` ; SQL dans `supabase/migrations/20261116_co_suivi_focus.sql`, helpers dans `lib/co-suivi.ts`), `formation-focus/notions` (« Notions » : `components/eleve/FocusNotions.tsx`, partagé avec `/admin` → Formation Focus → Notions où l’on ajoute et modifie ; une carte par notion abordée, table `focus_notions` — à ne pas confondre avec les étiquettes `notions_objectifs` —, `contenu` = résumé sur la carte, `details` = texte affiché en ouvrant la carte ; SQL dans `supabase/migrations/20261222_focus_notions.sql` et `…_details.sql`), `formation-focus/exercices` (« Exercices » : `components/eleve/FocusExercices.tsx`, partagé avec `/admin` → Formation Focus → Exercices ; en cartes, les exercices des séances publiées, des devoirs Focus et ceux marqués `exercices.visible_focus` ; filtre « faisable au looper » : `exercices.looper`, null = à préciser), `formation-focus/outils` (« Outils » : liste dans `lib/outils-focus.ts`, `components/eleve/FocusOutils.tsx` partagé avec `/admin` → Formation Focus → Outils, une sous-page par outil ; `outils/scripts` → `components/eleve/ScriptsImpro.tsx` + `.css` (« Scripter une impro » : blocs larges — solo, boucle rythmique, basse… — avec début, fin et commentaire factuel ; « Arrêt d’une boucle » : on choisit sur la frise celle qui s’arrête, frise, enregistrement automatique ; table `impro_scripts`, lue par tout le groupe et modifiée par l’auteur ; types et helpers dans `lib/scripts-impro.ts`, SQL dans `supabase/migrations/20261222_impro_scripts.sql` ; lien « Scripter cette impro » dans le Co-suivi) ; `outils/intervalles` → `components/eleve/IntervallesMorceaux.tsx` (morceaux connus par intervalle et par sens, propositions + ajouts des élèves ; table `intervalles_morceaux`, SQL dans `supabase/migrations/20261222_intervalles_et_exercices_focus.sql`) ; `outils/gestes` → `components/eleve/GestesFocus.tsx` (pour le moment dans `/admin` seulement, `adminSeulement` ; une carte par action, variantes par langage : Vocal Painting, Rythme Signé… ; « Notre groupe » en premier ; table `focus_gestes`, SQL dans `supabase/migrations/20261222_focus_gestes.sql`) ; `outils/ressources` → `components/eleve/RessourcesFocus.tsx` (applis et sites, gérés dans `/admin` ; table `focus_ressources`, SQL dans `supabase/migrations/20261222_focus_ressources.sql`) ; `outils/gammes` → `components/eleve/GammesPiano.tsx` + `.css`, les gammes majeure et mineure sur un piano avec tons, demi-tons et intervalles ; `outils/cartes-harmonisation` → `components/eleve/CartesHarmonisation.tsx` + `.css`, qui monte `lib/cartes-harmonisation/` — logique et données portées du dépôt `music-tools`, à recopier de là si les cartes changent ; cartes maîtrisées et réglages gardés dans le navigateur), `formation-focus/seances` (séances Focus, `components/eleve/FocusSeancesEleve.tsx` ; le dernier pilier, « Le travail autonome », affiche les `devoirs` rattachés à la séance via `devoirs.seance_id` — créés, modifiés, rattachés ou détachés depuis `components/FocusSeancesManager.tsx` avec le `DevoirForm` de `DevoirsManager`, SQL dans `supabase/migrations/20261020_devoirs_seance_focus.sql` ; pas de « Suivi des séances » pour Focus, `formation-focus/suivi` redirige ici), `formation-focus/devoirs` → `components/DevoirsManager.tsx` : tables `devoirs` (exercice, commentaire, date limite, étiquettes ; « Contenu à venir » si vide) et `devoirs_rendus` (un rendu par élève, bouton « J’ai rendu l’exercice »), SQL dans `supabase/migrations/20261007_devoirs.sql`), **Cours** (`cours/suivi`), **Ateliers** (`ateliers/suivi`). Chaque page `suivi` rend `components/eleve/SuiviSeances.tsx` (wrapper) → `components/SuiviSeancesManager.tsx` pour son contexte : tableau des récaps de la table `suivi_seances` + modale de détail (exercices), lecture filtrée par la RLS selon les étiquettes, création/modification en modale pour les admins. Le même manager, sans contexte, sert l’onglet « Suivi des séances » de `/admin` (filtre + choix du contexte). De même, `DevoirsManager` avec `contexte` Focus et sans `userId` sert l’onglet « Formation Focus → Devoirs à rendre » de `/admin` (liste des rendus ; pas de bouton de rendu) ; sans `contexte`, il gère tous les contextes avec filtre (plus utilisé dans `/admin` pour l’instant). L’onglet « Exercices » de `/admin` rend `components/ExercicesManager.tsx` (table `exercices` : titre, `description`, `auteur`, `source` + `source_url` — ex. « Sources RIV » pour les fiches importées de ressources-improvisation-vocale.org, affichés par `ExerciceDetail` et dans les ateliers —, `notions_objectifs` = liste d’ids de la table `notions_objectifs` (colonne `type` : `notion`, `objectif` ou null = autre étiquette comme « Jeu » ou « Fiche théorique » ; SQL dans `supabase/migrations/20261222_exercices_auteur_source_types_etiquettes.sql`), choisis via `NotionPicker` avec recherche et création à la volée — SQL dans `supabase/migrations/20261007_notions_objectifs.sql` ; supprimer un exercice le retire aussi des `suivi_seances.exercices`). Modale, champs et boutons partagés dans `components/ManagerUI.tsx` (types dans `lib/suivi.ts`, SQL dans `supabase/migrations/20261007_suivi_seances.sql`). Briques visuelles partagées dans `components/eleve/ui.tsx`.
- `app/formation-focus/page.tsx` — page de la formation longue "Formation Focus" (co-improvisation vocale & circlesong) ; son calendrier (dates, devoirs) vient de `lib/formation-focus.ts`, partagé avec l’espace élève
- `app/mentions-legales/page.tsx` — mentions légales
- `app/layout.tsx` — root layout (header, footer, global styles)

### Components

`components/` — shared React components:
- `Header.tsx` — navigation header
- `FloatingRdv.tsx` — floating Calendly button
- `SocialBar.tsx` — fixed social links sidebar
- `AteliersFormatPanel.tsx` — interactive bento grid + slide-in panel for ateliers formats
- `WorkshopsSection.tsx` — upcoming workshops grid (BilletWeb data)

### Backend / API

- `app/api/billetweb/route.ts` — Next.js Route Handler, proxy to BilletWeb API. Reads `BILLETWEB_USER_ID`, `BILLETWEB_API_KEY` from environment variables. The API key must never be exposed client-side. (A legacy duplicate used to live at the repo-root `api/billetweb.js` — that top-level `/api` directory alongside Next.js App Router API routes caused Vercel to misroute all `/api/*` traffic through it in production; it has been removed.)
- `app/api/admin/users/route.ts`, `app/api/admin/users/[id]/route.ts` — Next.js Route Handlers wrapping the Supabase Admin API (list/invite/delete auth users, for the "Élèves" tab in `/admin`). Use `lib/supabase-admin.ts` (server-only client built with `SUPABASE_SECRET_KEY`) — never import it from a `'use client'` file. Every handler verifies the caller's Supabase session via the `Authorization: Bearer <access_token>` header before touching the Admin API, then `requireAdmin` checks the caller has the `admin` tag in `student_tags` (accounts are only created by invite, no public signup).
- Drive Focus (co-suivi) : `lib/google-drive.ts` (server-only) lit le dossier Drive Focus via un script Google Apps Script exécuté avec le compte Google de la formatrice (`scripts/drive-focus.gs`, déployé en application web ; gratuit, pas de console Google Cloud ni de carte bancaire) : `GOOGLE_APPS_SCRIPT_URL` (URL …/exec) et `GOOGLE_APPS_SCRIPT_TOKEN` (jeton secret, identique à `JETON` dans le script, qui ne sert que le dossier Focus). `app/api/admin/drive/files/route.ts` liste les fichiers (admin) ; `app/api/focus/enregistrements/[id]/lien/route.ts` vérifie que l’appelant est Focus ou admin et renvoie une URL signée (HMAC, `MEDIA_SIGNING_SECRET` ou à défaut `SUPABASE_SECRET_KEY`) vers `app/api/focus/media/[fileId]/route.ts`, qui sert le fichier par morceaux de 2 Mo (réponses 206, sous la limite de 4,5 Mo de Vercel ; avance rapide possible) — un lecteur `<audio>` ne peut pas envoyer d’en-tête Authorization.
- Notifications e-mail du co-suivi : `app/api/focus/notifications/route.ts` (appelée par `notifier()` de `lib/co-suivi.ts` juste après l’action) — « J’ai rendu l’exercice » sur un devoir Focus → e-mail à la formatrice (`NOTIF_ADMIN_EMAIL`, par défaut contactdonnerdelavoix@gmail.com) ; nouveau commentaire → e-mail à l’élève de l’enregistrement. La route vérifie en base que l’action a eu lieu et vient de l’appelant, envoie via le `doPost` du script Google (MailApp, 100 e-mails/jour) et note l’envoi dans `notifications_envoyees` (un e-mail par commentaire, un par devoir rendu et par 24 h ; SQL `supabase/migrations/20261117_notifications_envoyees.sql`).
- `app/api/admin/formation-focus-candidatures/route.ts` — Route Handler proxying the Tally API (`GET /forms/{formId}/submissions`) to list responses to the Formation Focus application form ([tally.so/r/2EydxM](https://tally.so/r/2EydxM), linked from `/formation-focus`), for the "Candidatures Formation Focus" tab in `/admin`. Reads `TALLY_API_KEY` (server-only). Same `requireAdmin` check as the users routes.

### Auth (Supabase)

- `lib/supabase-client.ts` — browser client (publishable key, safe to expose).
- Login (`/espace-eleve`) is email/password only — no signup form. Accounts are created by an admin inviting a student from `/admin` → Élèves, which sends a Supabase invite email.
- Both the "forgot password" email and the invite email redirect to `/reset-password`, which detects the recovery/invite session Supabase establishes on load and lets the user set a password via `updateUser`.
- `public.student_tags` (Postgres table, RLS from `supabase/migrations/20261007_student_tags_admin_rls.sql`: a user reads only their own row; admins — via the `public.is_admin()` function — read and write all rows) — `user_id uuid` (FK to `auth.users`, `on delete cascade`) + `tags text[]`. Queried directly client-side (like `posts`, no API route needed). After login, `lib/student-access.ts` (`homePathFor`) sends admins to `/admin` and everyone else to `/eleve`. Tag definitions (key/label/color) live in `lib/student-tags.ts` — add a new tag there and it appears automatically as a toggle pill in `/admin` → Élèves.

### Styles

- `app/globals.css` — global CSS with Tailwind directives
- `styles.css` — shared CSS variables and component styles (bento tints, glass panels, animations)

CSS variables:
- `--color-deep-bg`: `#0d0218` (dark purple/navy background)
- `--color-primary`: `#5b2ab5` (purple)
- `--color-accent`: `#cf3594` (pink/rose)
- Font: Josefin Sans (Google Fonts), weights 300–700

### Static assets

All static files live in `public/`. Images are at `public/assets/` and served at `/assets/`.

### Configuration & secrets

- `.env.local` — local secrets (not committed). Required vars: `BILLETWEB_USER_ID`, `BILLETWEB_API_KEY`, `EMAILJS_PUBLIC_KEY`, `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`, `SUPABASE_SECRET_KEY` (Supabase Admin API), `TALLY_API_KEY` (Tally API, personal access token from tally.so → Settings → API Access) , `GOOGLE_APPS_SCRIPT_URL` + `GOOGLE_APPS_SCRIPT_TOKEN` (script Google du Drive Focus), optionnellement `MEDIA_SIGNING_SECRET` — server-only, never expose client-side; must also be set in Vercel project env vars.

### Deployment

Deployed on Vercel with Next.js framework. `vercel.json` declares `"framework": "nextjs"`.
