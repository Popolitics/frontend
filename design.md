# design.md — POPolitics

> Référence de design pour les humains **et** les agents IA (Claude, Codex, agent Figma).
> **Avant** de produire ou modifier une UI : lis ce fichier en entier. **Après** : passe la checklist (§12).
> Ce document décrit **ce qui est réellement construit** dans `frontend/`. Les valeurs viennent du code, pas l'inverse : si le code et ce fichier divergent, signale-le.
>
> Sources :
> - Figma « Modèle charte graphique » : page *Maquettes*, frame **Moodboard - Grainy/Blur** (`1756:343`) et palette (`1756:371`–`375`).
> - Wireframes MVP (PDF, 10 pages).

> ⚠️ **Données et IA : solutions temporaires pour le développement du front.** Voir « Données et IA : solutions temporaires » (fin du document). Ce qui alimente le site aujourd'hui (JSON générés par script, connecteur Mistral/Ollama) ne sert qu'à construire et tester l'interface avec de vraies données. En production, les données viendront de `data-service` et l'IA de `ia-service`.

---

## 1. Intention

POPolitics rend lisibles les décisions des élus (scrutins, députés, textes) à partir des données officielles.

**Direction artistique : « éditorial républicain, grainy & blur ».**
- **Page blanche, lumineuse.** Le fond est blanc. Le crème papier est réservé à des **surfaces** (cartes, éléments « imprimés »).
- **Typo éditoriale** : serif à fort contraste pour les titres, grotesque neutre pour l'UI.
- **Signature bleu-blanc-rouge flou et grainy** : des halos de couleur très flous, qui se mélangent et ondulent lentement, avec un grain fin, comme une photo imprimée.
- **Formes nettes du moodboard** : étoile à 4 branches rouge, fine flèche, coins carrés.

**Ton :** sérieux, fiable, neutre, mais vivant et contemporain. Ni site gouvernemental austère, ni dashboard SaaS générique, ni « AI slop ».

**Ressenti recherché :** clair, doux, mat. Retours répétés pendant le design :
- « trop sombre », « trop grainy, caricatural », « pas assez smooth » ;
- et à l'inverse « pas assez grainy », « manque de clair ».

On vise **l'entre-deux** : lumineux, grain fin et visible, flou généreux.

---

### Logo (`components/Logo.tsx`)
- **Direction « Étoile »** (validée) : le mot « POPolitics » en **Instrument Serif** bleu marine. Le point du « i » est remplacé par la **petite étoile rouge** du moodboard (morph `etoile`, `deco`).
- Tailles : `sm` 26 px, `md` 34 px (navbar), `lg` 64 px. Version `inverse` crème sur fond sombre.
- **Favicon** (`app/icon.svg`) : l'étoile rouge seule sur un carré marine (le nom complet serait illisible à 16 px).
- Ancien logo (cercle et cravate, `public/logo.png`) : abandonné.
- Pistes écartées : monogramme « P » grainy, orbe bleu-blanc-rouge, manchette « POP ».

---

## 2. Couleurs

### 2.1 Primitives (`app/globals.css`, collection Figma « Popolitics / Primitives »)

| Token | Hex | Rôle |
|---|---|---|
| `navy-900` | `#112C5C` | Bleu marine institutionnel : titres, texte de marque |
| `navy-50` | `#E8ECF4` | Fond d'information (« En bref ») |
| `red-500` | `#FD3848` | Rouge vif : **déco uniquement** (étoile, soulignements, focus) |
| `red-700` | `#C41E2C` | Rouge lisible (texte rouge, 5,2:1 sur crème) |
| `blue-500` | `#2F4BFF` | Bleu électrique des halos |
| `cream-50` | `#F6F0E8` | Crème (texte inversé, surfaces) |
| `sand-200` / `sand-400` | `#DCD1C4` / `#B8AC9D` | Bordures, séparateurs |
| `ink-700` / `ink-950` | `#3A3A3A` / `#000000` | Texte secondaire / texte principal |

**Couleurs « matière »**, propres aux effets et utilisées dans les composants, pas comme tokens d'interface :

| Usage | Hex |
|---|---|
| Papier mat (`PAPER_BG`, `lib/paper.ts`) | `#F4EFE8` |
| Fond pâle de l'orbe bleu (bloc compte) | `#E8ECF3` |
| Halos : bleu électrique / bleu profond / bleu ciel / bleu poudré | `#2F52FF` / `#1C30DA` / `#7FA6E0` / `#B4CBF2` |
| Halos : rouge / rouge clair / rose | `#FF2020` / `#FF6E5E` / `#F2A39C` |
| Halos : indigo / blanc chaud | `#1D1A63` / `#FBF6F1` |

### 2.2 Sémantiques (à utiliser dans le code : `bg-bg`, `text-brand`…)

| Token | Valeur | Usage |
|---|---|---|
| `bg` | **blanc** | Fond de page |
| `bg-subtle` | sand-200 | Survols discrets |
| `bg-info` | navy-50 | Encart « En bref » |
| `surface` | blanc | Cartes (scrutins, agenda) |
| `fg` / `fg-muted` / `fg-inverse` | ink-950 / ink-700 / cream-50 | Textes |
| `brand` | navy-900 | Titres, liens de marque, texte des boutons clairs |
| `accent` | red-700 | Texte rouge (rare) |
| `deco` | red-500 | Étoile, soulignement actif, focus du champ |
| `border` / `border-strong` | sand-200 / ink-950 | Bordures |
| `focus` | red-500 | Anneau de focus clavier |

> Les mêmes noms existent dans Figma (collection « Popolitics / Color »), avec leur code syntax `var(--color-…)`.
> **Ne jamais écrire de hex en dur dans l'UI**, sauf pour les couleurs « matière » du §2.1, dans les composants d'effet.

### 2.3 Votes (wireframes : lisibles par les daltoniens)

| Token | Hex | Usage |
|---|---|---|
| `vote-pour` | `#2F6DB5` | Barres (4,67:1) |
| `vote-contre` | `#C2610F` | Barres (3,7:1) |
| `vote-abstention` | `#8C867E` | Barres (3,18:1) |
| `vote-non-votant` | `#DCD1C4` | Segment « vide » |
| `vote-*-subtle` + `vote-*-text` | — | Badges (≥ 6:1) |

> ⚠️ **Neutralité politique.**
> - Le bleu-blanc-rouge est **décoratif et républicain**. Il ne code **jamais** un camp ni un vote.
> - Pour / Contre s'affichent avec **libellé + couleur neutre** (bleu/orange), jamais rouge = contre.
> - Les couleurs de partis seront une palette à part (`party/*`), affichée seulement à côté du sigle.

---

## 3. Typographie

| Rôle | Police | Chargement |
|---|---|---|
| Titres, chiffres clés | **Instrument Serif** 400 (`font-serif`) | `next/font` dans `layout.tsx` |
| Texte, UI | **Geist** (`font-sans`) | `next/font` |
| Données, exemples, dates | **Geist Mono** (`font-mono`) | `next/font` |

**Échelle** (tokens Tailwind et styles de texte Figma) :

| Token | Mobile → desktop | Police |
|---|---|---|
| `text-display` / `-lg` | 56/56 → 96/96 | Serif |
| `text-h1` / `-lg` | 40/44 → 64/68 | Serif |
| `text-h2` / `-lg` | 30/34 → 40/44 | Serif |
| `text-h3` / `-lg` | 20/26 → 24/30 | Sans 600 |
| `text-label` | 12/16, MAJUSCULES, +0.08em | Sans 500 |
| corps | 16/24 (18/28 pour les intros) | Sans 400 |
| données | 12–14 | Mono |

**Règles :**
- Serif pour les **titres** et les **grands chiffres** uniquement : jamais pour l'UI ni les paragraphes.
- Les aides et exemples sont en mono : « Ex. : Camille Durand, 69003 ».
- Un seul H1 par page.

---

## 4. Formes, espacement, profondeur

- **Coins carrés partout** : cartes, boutons, vignettes du dôme, carte élu, panneaux.
  - Seules exceptions : les pastilles de thème et les badges (`rounded-full`), et le petit libellé « Résultat ».
  - Tentative écartée : arrondir les vignettes du dôme à 8 px.
- **Échelle d'espacement 4 px** : 4, 8, 12, 16, 24, 32, 48, 64, 96, 128.
- **Conteneur** : `max-w-7xl` (1280 px), gouttières de 16 px en mobile et 32 px en desktop.
- **Sections** : 64 px de padding vertical en mobile, 96 px en desktop.
- **Bordures** : 1 px `border` (sable) pour délimiter, sans fond coloré.
- **Ombres** : aucune au repos. Seule exception : la carte élu au survol (ombre douce pendant l'inclinaison 3D).

---

## 5. Signature : grainy blur

### 5.1 Principe
Ce n'est **jamais un dégradé linéaire** (il donne des bandes : rejeté). C'est :
1. Des **halos** : des formes organiques (morphs, §5.3), très floues, qui débordent et se mélangent.
2. Un **grain fin** posé par-dessus (variante **A** validée : léger, `mix-blend-overlay`, sans dithering).
3. **Du blanc entre le bleu et le rouge**, toujours : sinon le mélange vire au violet (interdit).
4. **Un mouvement lent** : les formes ondulent sur 9 à 20 s, et tout s'arrête avec `prefers-reduced-motion`.

### 5.2 `<GrainyBlur />` (`components/GrainyBlur.tsx`)

```tsx
<GrainyBlur variant="drapeau" className="h-40 w-full" />
<GrainyBlur variant="bleu-bouton" fit="stretch" grain={0} />  // inside a button
```

| Prop | Valeurs | Défaut |
|---|---|---|
| `variant` | voir tableau ci-dessous | `diagonale` |
| `fit` | `cover` (cadre 452×396 recadré sans déformation) · `stretch` (composition tassée au conteneur, flou en px : pour les formats très larges comme un bouton) | `cover` |
| `animate` | ondulation des morphs | `true` |
| `grain` | opacité du grain, de 0 à 1 | `0.85` |

**Variantes** (catalogue visible sur `/lab-morphs`, page temporaire) :

| Variante | Composition | Usage actuel |
|---|---|---|
| `diagonale` | Bleu en bas à gauche → blanc → rouge en haut à droite | Bandeau de la carte élu |
| `drapeau` | Trois bandes verticales fondues | — |
| `horizon` | Ciel bleu, horizon blanc, sol rouge | — |
| `eclat` | Éclat blanc au centre, bleu et rouge autour | — |
| `coins` | Rouge en haut à gauche, bleu en bas à droite | — |
| `brume` | Pastel : bleu poudré, rose, blanc | — |
| `maree` | Vagues bleues et rouges, écume blanche | — |
| `orbe-bleu` | Orbe bleu sur pâle `#E8ECF3` | Bloc « Suivez vos élus » |
| `orbe-rouge` | Orbe rouge sur crème | — |
| `bleu-bouton` | Bleu électrique, reflets clairs en haut, indigo en bas | Boutons principaux (`OrbButton`) |

> Écartée : la composition « tricolore » d'après la tuile du moodboard (avis : n'aimait pas).

### 5.3 Bibliothèque de morphs (`lib/morphs.ts`, `components/Morph.tsx`)

Ce sont les formes organiques des halos et des éléments décoratifs. Chaque morph est un tracé SVG lisse, construit à partir d'un profil de rayons et lissé en courbes de Bézier.

`ovale` · `orbe` · `goutte` · `haricot` · `petale` · `nuage` · `etoile` (l'étoile à 4 branches du moodboard) · `croissant` · `organique`

```tsx
<Morph name="etoile" color="var(--color-deco)" duration={16} />
```

- **Animation** : une onde lente qui fait le tour de la forme (même nombre de points d'une étape à l'autre, en SMIL `animate d`). C'est une ondulation douce, sans crénelage.
- Une première version, où chaque point bougeait à l'inverse de son voisin, donnait des contours **hexagonaux** : rejetée.
- **Flou** : une forme très floue devient une tache ronde. Pour que la silhouette se lise (étoile, ovale), garder un flou doux (2 à 3 px pour un petit élément).
- **À ne pas faire** : dessiner des blobs à la main dans un composant (`rounded-full` + `blur`). Le rendu a été jugé « nul ». On passe toujours par `Morph` ou `GrainyBlur`.

### 5.4 Matière papier (`lib/paper.ts`)

| Export | Rôle |
|---|---|
| `PAPER_BG` | Crème papier `#F4EFE8` |
| `PAPER_TOOTH` | Relief du papier (bruit éclairé en lumière rasante), en `mix-blend-multiply`, opacité **0,18** |
| `GRAIN` | Grain fin partagé (variante A), en `mix-blend-overlay` |

Règle : la texture papier doit **se sentir, pas se voir**. Grain fort, fibres visibles ou effet « Canson caricatural » : rejetés.

### 5.5 Où l'utiliser
- **Oui** : hero, bloc d'inscription, carte élu, boutons principaux, étoile décorative, images de partage.
- **Non** : tableaux, formulaires (hors bouton), fond de texte long.

---

## 6. Composants construits

| Composant | Fichier | Règles clés |
|---|---|---|
| **Header** | `components/Header.tsx`, `NavLinks.tsx`, `SearchToggle.tsx` | Logo `Étoile` taille `md`. **Sticky** en haut, fond blanc translucide flouté (`bg-bg/80 backdrop-blur-md`). Desktop en **grille 3 colonnes** (logo · liens centrés · actions), pour que les liens ne bougent jamais. Liens : **soulignement rouge** qui se déroule de gauche à droite au survol (300 ms) et reste sur la page active. **Recherche compacte** : loupe → champ éditorial souligné (rouge au focus), fermeture avec Échap ou en sortant du champ vide, la loupe devient « Lancer la recherche » dès qu'il y a du texte. « Mon espace » en `OrbLink` taille `sm`. Mobile : burger `<details>` (☰ / ✕), même champ souligné, `OrbLink` pleine largeur |
| **Footer** | `components/Footer.tsx` | Source des données + liens légaux. Marge basse pour le bouton flottant |
| **Bouton flottant** | `components/AskButton.tsx` | « Demander à POPolitics », marine, fixe en bas à droite, sur toutes les pages |
| **Hero** | `components/HeroElu.tsx` | Disposition du wireframe p.1 (voir ci-dessous) |
| **Dôme de députés** | `components/reactbits/DomeGallery.tsx` | React Bits, modifié (voir ci-dessous) |
| **Carte élu** | `components/CarteElu.tsx` | Papier mat, bandeau `GrainyBlur diagonale`, photo d'identité avec marge papier ; en face, **logo du parti** sur une étiquette blanche (bordure fine, coins carrés, ombre légère, logo contenu ; monogramme serif si aucun logo libre, ex. PS). Parti = rattachement financier officiel, « Ensemble ! » précisé par le groupe (Renaissance, MoDem, Horizons). Logos : Wikimedia Commons, liés à distance, nom en serif, participation en grand chiffre. **Survol : inclinaison 3D** vers le pointeur (max 10°, perspective 900 px, `scale 1.02`, lumière diffuse, ombre douce), mesurée sur le **conteneur fixe** et non sur la carte qui s'incline, donc sans scintillement sur les bords. Rien avec reduced-motion |
| **Bouton principal grainy** | `components/ui/OrbButton.tsx` (`OrbButton`, `OrbLink`, tailles `md` / `sm`) | Fond `GrainyBlur bleu-bouton` en `stretch`, double grain, texte crème avec légère ombre marine, fine flèche. Survol : fond `scale 1.1`, flèche +4 px. Utilisé pour « Voir mon député » et « Créer mon compte » |
| **Boutons simples** | `components/ui/Button.tsx` | `primary` (marine), `secondary` (contour noir), `accent` (red-700). Coins carrés |
| **Badges** | `components/ui/Badge.tsx` | `PositionBadge` (Pour/Contre… : libellé obligatoire), `ResultatBadge` (Adopté/Rejeté, neutre), `ThemeChip` (pastille), `Eyebrow` (label) |
| **Barre de vote** | `components/ui/VoteBar.tsx` | Barre décorative + décompte écrit (« 312 pour · 221 contre · 18 abstention »). **Dans la DA** : barre de 12 px, segments aux couleurs de vote (jamais le rouge/bleu de marque), remplis comme un halo (clair à gauche, profond à droite, `voteFill`) et couverts du grain, séparés par un filet blanc de 2 px. Le reste jusqu'à la `base` est en papier crème. **Seuil** : filet d'encre surmonté de l'**étoile rouge du logo** (`SeuilEtoile`). `VoteSwatch` est la pastille granuleuse des légendes. Écartés : aplats saturés, trait noir épais comme repère, carrés de légende plats |
| **Carte scrutin** | `components/ScrutinCard.tsx` | **Carte blanche**, bordure fine, coins carrés. Ordre de lecture : (1) date et type en mono discret ; (2) **titre en grand serif bleu** (26 px), le point d'accroche, cliquable sur toute la carte ; (3) **verdict sur une ligne** : carré granuleux bleu (adopté) ou rouge (rejeté), « Adopté » en gras, puis l'écart (« 91 voix d'écart », « 51 voix manquantes » quand il y a un seuil) ; (4) **le vote en face-à-face** : « 312 POUR » à gauche et « CONTRE 221 » à droite, chacun au-dessus de son bout de barre. La `VoteBar` va pour → abstention → contre, l'étoile marque les voix nécessaires (la majorité des exprimés par défaut, sinon `seuil` + `base`, par ex. 289/577) : on voit d'un coup d'œil si le bleu l'atteint. Dessous, « ✦ majorité : 267 » et les abstentions ; (5) « En bref » sous un filet pointillé. **L'orbe grainy du coin suit le résultat** : bleu = adopté, rouge = rejeté (`ORBE_RESULTAT`) ; il grossit légèrement au survol. **Lignes alignées d'une carte à l'autre** (grille `subgrid`, 5 lignes par carte). Légende sous la grille. Survol : légère élévation, ombre douce, soulignement rouge sous le titre. Écartés : fond papier crème, bandeau GrainyBlur en haut, fond grainy complet, grands chiffres serif (aucun point d'accroche), verdict plus gros que le titre, badge pilule du résultat, orbes en alternance sans lien avec le résultat, barre pour → contre → abstention avec les chiffres loin de leurs segments |
| **Agenda « Bientôt au vote »** | `app/page.tsx` (données `AGENDA`, `lib/mock-accueil.ts`) | Liste éditoriale sans cadre : filet d'encre en haut, filets sable entre les lignes. Par ligne : **grand numéro du jour en serif bleu** (44 px) avec « MAR. DÉC. » en mono dessous ; **titre en serif 22 px**, le point d'accroche ; l'étape dessous. Quand l'étape est un **vote des députés** (`vote: true`), elle est marquée par l'**étoile rouge du logo** et écrite en gras, sinon par un petit carré vide en gris. Le thème est un lien mono majuscule souligné, à droite (sous l'étape sur mobile). Mini-légende sous la liste. Écartés : tableau encadré avec date en petit mono, titre en sans gras et pastilles arrondies (rien ne ressortait, toutes les étapes avaient le même poids) |
| **Explorer par thème** | `components/ThemesGrid.tsx` | Grille de tuiles blanches, 2 colonnes, séparées par un filet sable (coins carrés). Par tuile : numéro mono « 01 », **nom du thème en serif bleu 22 px** en bas, et en haut à droite **une forme organique propre au thème** (bibliothèque de morphs), floutée et granuleuse comme les orbes, coupée par la tuile. Bleus et rouges des orbes en damier, jamais de violet. Le grain est masqué à la silhouette floue de la forme : il n'apparaît que sur la couleur. **Survol** : la forme grossit et tourne (×1,45, 24°), la flèche glisse, le nom reçoit le soulignement rouge des cartes scrutin. Écartés : pastilles arrondies à bord noir (génériques, hors DA) |
| **Champ** | `components/ui/Input.tsx` | Champ encadré standard (rayon 4 px) |

### Hero (`HeroElu`)
- **Grille** : 2 colonnes `1.65fr / 1fr`, alignées en haut sur le H1. Le panneau de droite a la même hauteur que la colonne de gauche.
- **Gauche** :
  - H1 en serif : « Comprendre ce que décident vos élus. En toute clarté. » ;
  - une intro ;
  - le bloc **« Trouver mon député »**, qui comprend :
    - un fond **blanc** et une fine bordure sable (le fond beige a été rejeté : « sombre ») ;
    - l'**étoile** rouge d'environ 80 px dans le coin haut gauche, coupée par le bord, floue (2 px), grainée et ondulante, posée **derrière** le titre ;
    - le titre **aligné** sur le champ (même marge gauche : le décaler a été rejeté) ;
    - un **champ éditorial** : simple soulignement noir qui passe au rouge au focus, sans cadre et sans anneau de focus (le carré rouge a été rejeté) ;
    - le `OrbButton` « Voir mon député », aligné sur le bas du champ ;
    - une ligne d'aide en mono qui annonce le résultat (`aria-live`).
- **Droite** : le dôme, puis les résultats de `trouverElus`, affichés par `components/ResultatsElus.tsx`. La recherche accepte un nom (≥ 2 lettres, sans tenir compte des accents), un code postal, un département (« 75 »), un groupe (« groupe b »), un parti (nom complet ou sigle : « Renaissance », « PCF ») ou « tous » (test de volume).
  - **Selon le nombre de résultats** :
    | Résultats | Affichage |
    |---|---|
    | 1 | Carte seule, sans libellé au-dessus. **Bouton « Voir sa fiche » sous la carte** (`OrbLink` sm, le bouton principal du site), au-dessus des cartes dans l'empilement (`z-[60]`), donc jamais caché. La carte reste **cliquable en entier** (raccourci souris, masqué au clavier et aux lecteurs d'écran, car le bouton fait ce rôle), avec le curseur main. Écartés : le libellé « Résultat », le lien texte sous la carte (caché par l'éventail), le bouton dans la carte, l’étiquette « Voir la fiche → » qui suivait le curseur |
    | 2 à 3 (`MAX_CARTES`) | **Éventail** : cartes à 80 %, décalées et inclinées de ±6°. Au survol de la carte ou de son lien, elle **se soulève et s'écarte vers l'extérieur** (−26 px, ±34 px, redressée, ×1,07), puis passe devant **150 ms après**, une fois dégagée, au lieu de traverser l'autre carte. Au départ, elle redescend et repasse derrière après 260 ms. La zone de survol reste **fixe** (seule une couche intérieure bouge), ce qui évite le scintillement quand on survole par le bas. Ligne mono discrète « N députés · plusieurs circonscriptions » au-dessus (sans pastille). **Un seul bouton** sous l'éventail, « Voir la fiche de [nom] », qui suit la carte survolée (celle du milieu par défaut) ; chaque carte reste cliquable |
    | 4 et plus (département, groupe, nom fréquent… testé jusqu'à 124) | **Liste compacte** qui défile dans le panneau : titre serif « N députés », « Affinez avec un nom ou un code postal » en mono, lignes avec mini-photo, nom en serif, groupe et circonscription en mono et une flèche, fondu en bas, entrée décalée des 15 premières lignes (`rowIn`). **Au survol d'une ligne**, une petite carte (×0,56) apparaît à droite du curseur, ou à gauche s'il manque de place. Elle arrive avec un petit balancement (`previewPop`), suit le curseur avec un léger ressort et penche selon la vitesse. Elle est désactivée au toucher et sans animation en reduced-motion. **Au clic**, la carte de l'élu remplace la liste, à la place du dôme, en grandissant depuis l'aperçu. Cmd/Ctrl + clic ouvre toujours la fiche |
  - **Transition « sortie du deck »** (de 1 à 3 cartes) :
    - chaque carte **part d'une vraie vignette du dôme** : celle de l'élu si elle est visible, sinon la plus proche ;
    - `useLayoutEffect` mesure la vignette et la carte avant l'affichage, puis la carte part de la position et de la taille de la vignette (`--fx`, `--fy`, `--fs`, `@keyframes cardFromDeck`, 0,9 s, décalée de 120 ms par carte) ;
    - la vignette disparaît du dôme, qui s'estompe **après** le départ de la carte (délai de 200 ms, `scale 1.06`, flou léger) ;
    - **au retour**, la carte rentre dans sa vignette (`cardToDeck`, 0,45 s) et la vignette réapparaît.
  - « Voir mon député » : 1 résultat → la fiche, plusieurs → `/deputes?q=…`. La ligne d'aide résume (noms, ou « N députés, affinez… »).
  - Pas de libellé sur le dôme.
  - Reduced-motion : aucun envol (affichage direct), animations ramenées à 1 ms.

### Dôme (React Bits `DomeGallery`, modifié)
- **Rendu à la taille de la démo** (750×410), puis **mis à l'échelle en « cover »** sur le panneau. Le composant n'est dense et bombé qu'à cette échelle : en plus petit, il paraît clairsemé ou plat.
- **Ajouts** marqués `[POPolitics]` dans le fichier :
  - `autoRotateSpeed` (4°/s, pause pendant le glisser-déposer, arrêt avec reduced-motion) ;
  - `showOverlays={false}`.
- **Bords** : pas de cadre. Fondu de transparence (côtés de 5 à 28 %, haut et bas de 2 à 18 %), plus un flou progressif sur 3 couches (2, 5 et 10 px). Des bandes de 8 px couleur page masquent un artefact de Chrome au bord.
- **Vignettes** carrées. **Portraits officiels** des députés (assemblee-nationale.fr), 175 vignettes : des députés répartis sur tous les groupes, et **les logos des partis glissés parmi eux** (une vignette sur 9, chaque parti deux fois, jamais côte à côte). Une vignette logo est blanche, avec un filet fin, et montre le logo entier avec une marge (`contain`). Un clic sur un logo liste les députés du parti, et un clic sur une photo ouvre la carte de l'élu.

### Bloc « Suivez vos élus » (`app/page.tsx`)
- Fond `#E8ECF3`, la couleur pâle de l'orbe. L'orbe bleu à droite, à ses proportions, **fondu vers la gauche** (pas de raccord visible).
- Texte marine et bouton `OrbLink`.
- Version écartée : un fond marine avec l'orbe enfermé dans un rectangle, qui faisait une coupure nette.

---

## 7. Mouvement

- Toutes les animations passent par **`useReducedMotion()`** (`lib/useReducedMotion.ts`) : morphs, rotation du dôme, inclinaison de la carte.
- **Rythmes** :
  - morphs : de 9 à 20 s par cycle ;
  - dôme : 4°/s (8°/s jugé trop rapide) ;
  - survols : de 120 à 700 ms, en `ease-out`.
- **Une seule animation forte par zone.** Rien d'animé dans les tableaux ni les formulaires (sauf le bouton).
- **React Bits** :
  - `DomeGallery` est utilisé ;
  - `ReflectiveCard` a été **retiré**, car son effet brillant et métallisé contredit la DA mate ;
  - les autres (`BlurText`, `CountUp`, `FadeContent`…) restent possibles, avec les couleurs du site, jamais violets.
- **Webcam** : jamais (la Reflective Card pouvait la demander).

---

## 8. Décisions et retours (à respecter)

| Sujet | Retenu | Rejeté |
|---|---|---|
| Fond de page | Blanc | Crème partout (test fait, blanc préféré) |
| Grainy blur | Halos de morphs + grain fin (A) | Dégradé linéaire, dithering, grain fort |
| Mélanges | Bleu → bleu ciel → blanc → rose → rouge | Bleu contre rouge direct (violet), « tricolore » du moodboard |
| Boutons principaux | Bleu grainy clair et nuancé (`bleu-bouton`) | Halos dessinés à la main, beige papier, cœur d'orbe trop sombre, Marée (trop pâle et peu lisible) |
| Carte élu | Papier mat doux + 3D au survol | Carte métal brillante (ReflectiveCard), papier trop grainé |
| Coins | Carrés | Arrondis (vignettes, carte) |
| Dôme | Dense, bombé, rotation lente, bords fondus | Cadre, bords coupés net, rayon trop grand (aspect carrousel plat) |
| Étoile | Décor flou et grainé, coupé par le bord | Grande au point de décaler le titre |

---

## 9. UX et accessibilité

- **Données d'abord** : chaque page répond à une question. Source et date visibles.
- **Contraste AA minimum** : sur le bouton `bleu-bouton`, le texte crème fait 4,9 à 6,4:1 sur le bleu électrique du centre. Les reflets clairs (bleu ciel, 2,2:1) doivent rester **en bordure**, hors du texte, et une légère ombre marine sous le texte sécurise la lecture. À revérifier à chaque retouche de la composition.
- **Focus** : anneau rouge de 2 px (dans `@layer base`, donc adaptable). Les champs éditoriaux utilisent le soulignement rouge à la place.
- **Pas d'information portée par la couleur seule** (votes, résultats).
- **Responsive** : vérifier à 375 et à 1440 px. En mobile, le dôme passe sous le formulaire : à revoir, car la carte apparaît hors de l'écran.

---

## 10. Interdits

- ❌ Dégradé linéaire comme « grainy blur ». ❌ Violet (bleu et rouge mélangés sans blanc).
- ❌ Blobs dessinés à la main. Utiliser `Morph` ou `GrainyBlur`.
- ❌ Effets brillants ou métallisés, glassmorphism, ombres SaaS. ❌ Coins arrondis (hors badges).
- ❌ Zones sombres massives (« c'est sombre ») : privilégier le clair.
- ❌ Icônes Lucide (utiliser Phosphor). ❌ Plus de 2 familles de polices.
- ❌ Webcam. ❌ Inventer des données sur des élus réels : les députés viennent de l'open data officiel, jamais retouchés à la main.
- ❌ Hex en dur pour l'UI (tokens §2.2).

---

## 11. Notes d'implémentation

- **Stack** : Next.js 16 (App Router), Tailwind 4 (`@theme` dans `app/globals.css`), Phosphor, `@use-gesture/react` (dôme).
- **pnpm 12.4.1** : le pnpm Homebrew ne sait pas passer à cette version. Lancer avec :
  ```bash
  node ~/Library/pnpm/.tools/pnpm/12.4.1/node_modules/pnpm/bin/pnpm.mjs <commande>
  ```
- **Tests** (Jest + Testing Library) :
  - `next/navigation` est remplacé par un double dans `jest.setup.ts` ;
  - le dôme est remplacé par un double dans les tests, car jsdom n'a pas de 3D.
- **Code tiers** : `components/reactbits/**` est exclu du lint. Ses modifications sont marquées `[POPolitics]`.
- **Députés réels** : `lib/elus.ts` lit `lib/data/deputes.json`, généré par `python3 scripts/build-deputes.py` à partir de l'open data (Assemblée nationale AMO10 + Scrutins, table communes → circonscriptions de data.gouv.fr, codes postaux La Poste). Participation = votes exprimés (pour, contre, abstention) / scrutins depuis le début du mandat, motions de censure exclues. Paris, Lyon et Marseille : un code postal renvoie tous les députés de la ville.
- **Données fictives restantes** : `lib/mock-accueil.ts` (agenda ; `SCRUTINS_SEMAINE` ne sert plus qu'à `/lab-grain`). À remplacer par l'API.
- **Page temporaire** : `/lab-morphs`, catalogue des morphs et des mélanges. À supprimer avant la mise en production.
- **Figma** :
  - variables et styles de texte synchronisés avec ces tokens ;
  - le composant « Grainy Blur » reste à créer (quota MCP atteint). Le script est prêt dans les notes de session.

---

## 12. Checklist avant de rendre

- [ ] Couleurs via tokens sémantiques (hex seulement pour les couleurs « matière » des effets).
- [ ] Contraste AA vérifié, surtout du texte sur du grainy.
- [ ] Grainy blur via `GrainyBlur` ou `Morph`, du blanc entre bleu et rouge, grain fin, rendu clair.
- [ ] Coins carrés, pas d'ombre au repos.
- [ ] Serif seulement pour les titres et les chiffres. Exemples et aides en mono.
- [ ] Animations lentes, et rien avec reduced-motion.
- [ ] Alignements vérifiés dans le navigateur (titres et champs, bas des boutons et du champ).
- [ ] Responsive vérifié à 375 et à 1440 px. Navigation clavier OK.
- [ ] Lint et tests verts.

---

## Fiche député (`app/deputes/[id]/page.tsx`, wireframe p.4)

- **Données réelles uniquement.** `scripts/build-deputes.py` génère aussi `lib/data/fiches.json` (3,1 Mo, **serveur seulement**, ne jamais l'importer depuis un composant client) :
  - derniers votes et écarts ;
  - taux d'alignement : part des votes exprimés (pour, contre, abstention) identiques à la position majoritaire de son groupe dans ce scrutin. **Cette position est recalculée à partir des votes du groupe** : la `positionMajoritaire` publiée les contredit parfois (par ex. LIOT publié « abstention » avec 18 pour et 4 abstentions). En cas d'égalité, le groupe est « partagé » ;
  - commission permanente, mandats en cours ;
  - moyennes de l'Assemblée.
  - Le titre court d'un scrutin est **dérivé du titre officiel** (« Amendement n° 15 · » + nom du dossier), jamais réécrit.
- **En-tête** : bloc bordé, portrait officiel avec marge papier, groupe avec sa couleur, nom en serif 64 px bleu, circonscription, « en mandat depuis juillet 2024 », commission, profession. À droite : étiquette du parti, `OrbLink` « Suivre ce député / cette députée », « Fiche officielle ↗ » (assemblee-nationale.fr). Orbe grainy bleu discret dans le coin.
- **En bref** : filet rouge à gauche, phrase en serif bleu écrite par un **gabarit fixe** à partir des indicateurs (sans IA générative), lien vers la méthode.
- **En chiffres** : tuiles séparées par un filet, chiffre en grand serif, **jauge granuleuse bleue** et **étoile rouge = moyenne de l'Assemblée** (même signe que le seuil des cartes scrutin). **Amendements déposés** comme premier signataire : la jauge est à l'échelle de 3 × la moyenne, la part adoptée en bleu profond ; dessous, « dont N adoptés · et M cosignés ».
- **Ses derniers amendements adoptés** (si au moins un) : 3 lignes, date, titre du texte en serif (lien vers sa page si elle existe, à l'ancre `#amendements`), n°, lieu, article, exposé raccourci, « Texte officiel ↗ ».
- **Ses derniers votes** : 6 lignes, date mono, titre court, n° de scrutin et sort, position avec sa pastille granuleuse et sa couleur de vote.
- **Quand il/elle s'écarte de son groupe** : panneau avec orbe rouge, total en grand serif, 3 derniers écarts (« Elle s'est abstenue · son groupe a voté contre »). Accords selon `civilite`.
- **Activité** (`components/FriseActivite.tsx`) : frise éditoriale des mandats en cours. À gauche, la date comme dans les listes de scrutins (jour en grand serif, mois en mono) ; au centre, un rail qui **se dessine au défilement** en dégradé bleu → rouge granuleux, et chaque nœud s'allume quand le rail l'atteint, avec un carré granuleux dont la couleur dépend du type d'organe (commission bleu, commissions spéciales/enquête navy, mission d'information rouge, groupe d'études bleu clair, groupe politique rouge foncé) ; la ligne glisse en place. Le mandat le plus récent porte un orbe granuleux et la mention « le plus récent » en rouge. Organe en serif, souligné en rouge au survol. Le rail se complète en bas de page. Rendu serveur = état final ; rien d'animé avec reduced-motion.
- **Pied** : « Données : Assemblée nationale (Open Data) · à jour au … » (date de génération).
- Liens encore sans page : `/deputes` (liste), `/inscription`, `/methode`.

---

## Scrutins (`app/scrutins/[id]/page.tsx`, wireframe p.2-3)

- **Données réelles.** Le script écrit `lib/data/scrutins.json` (serveur seulement, lu sur disque une fois par `lib/scrutins.ts` puis gardé en mémoire, jamais embarqué) pour 657 scrutins : les 400 derniers, plus tous les votes solennels, les motions de censure et les votes sur l'ensemble d'un texte. `lib/data/scrutins-index.json` les liste. Les autres numéros renvoient une 404, et la fiche député ne fait un lien que si le scrutin y figure.
- **Home** : « Cette semaine à l'Assemblée » utilise les vrais scrutins (`scrutinsMarquants`). On prend les 7 derniers jours de séance et 4 scrutins, dans cet ordre de priorité : censure, vote solennel, vote sur l'ensemble, puis les plus votés. L'eyebrow (« Du 24 au 26 novembre ») est calculé.
- **En bref** : gabarit fixe, sans IA (« Adopté par 362 voix pour et 118 contre. Pour : RN, EPR… »). Les non-inscrits n'ont pas de position collective.
- **Titre court** : dérivé du titre officiel (« Vote sur l'ensemble · … », « Amendement n° 15 · … », « Motion de censure (49.2) · déposée par … »). L'intitulé officiel est toujours affiché dessous.
- **Scrutin sur un amendement** : section 01 · L'amendement (`FicheAmendement`). L'amendement est retrouvé par le script (même dossier, même numéro, examiné en séance, sort le jour du scrutin) : 333 des 342 scrutins sur amendement. À gauche, l'exposé de l'auteur en serif, puis déposé par, article visé, lieu ; à droite, « Ce qu'il change dans le texte » (le dispositif) sur une feuille crème granuleuse, avec le lien officiel. Les sections suivantes passent à 02 et 03.
- **Hero pleine largeur** :
  - **à gauche** :
    - fil d'Ariane ;
    - type dans un cadre fin, date, demandeur ;
    - titre (`TitreFiche`, aussi sur la page d’un texte) : la nature du vote avant « · » (« Amendement n° 17 », « Article 3 ») passe sur une petite ligne sans-serif grise au-dessus ; le reste en serif bleu dont la **taille suit la longueur** (60 px jusqu’à 45 caractères, puis 48, 40, 34 px), interligne plus aéré (1,08 à 1,18), léger interlettrage, lignes équilibrées (`text-balance`), largeur limitée. Écarté : 60 px fixe, illisible sur les titres officiels longs ;
    - verdict sur une ligne (carré granuleux, « Adopté » ou « Rejeté », écart ; pour une censure, l'écart se mesure au seuil de 289) ;
    - « En bref » introduit par l'**étoile rouge du logo**, comme un guillemet ;
    - intitulé officiel sous un filet pointillé.
  - **à droite, l'hémicycle comme image principale** : 577 sièges, un point par député, pour à gauche puis abstention, contre, non-votants, et les absents en sable pâle. « 530 / 577 » au centre, puis une rangée de 4 chiffres serif sous un filet noir (pour en bleu, contre en orange), la majorité requise avec l'étoile, et « siège vide = absent ».
  - **Pas d'orbe dans le hero** : l'hémicycle se détache sur le blanc de la page.
  - L'hémicycle n'a pas de calque de grain : sur l'orbe, il formait un rectangle gris.
  - Écartés : le demi-donut du wireframe ; un orbe derrière l'hémicycle, d'abord coupé net par la colonne, puis fondu dans le blanc.
- **Sections numérotées** : index mono rouge (« 01 », masqué aux lecteurs d'écran), titre serif, filet d'encre, note mono à droite.
- **01 · Groupes en trois camps** : colonnes « Ont voté pour », « Se sont abstenus » et « Ont voté contre ». Pour chaque groupe :
  - sigle serif et couleur, cohésion en serif bleu, nom et nombre de membres ;
  - `VoteBar` rapportée aux membres, puis « 116 pour · 0 contre · 0 abst. ».
  - Les groupes partagés (cohésion sous 50 %) et les non-inscrits sont à part. Écarté : le tableau.
- **Députés** (`components/VotesDeputes.tsx`, client) : recherche sans accents, filtres groupe et position, « Votes atypiques uniquement » (vote différent de la majorité de son groupe, signalé en rouge), « par délégation », pages de 20. Un nom renvoie à la fiche député ; un député qui n'est plus en fonction est indiqué comme tel.
- **Bas de page** : deux **cartes blanches** à bordure fine, avec un orbe grainy dans le coin (fond crème écarté), qui se soulèvent au survol et soulignent leur titre en rouge : « Texte concerné » (la fiche du texte, `/textes/[ref]`) et « Source officielle » (le scrutin sur assemblee-nationale.fr).
- La page coupe le débordement horizontal (`overflow-x-clip`), car l'orbe sort de la colonne.

### Liste des scrutins (`app/scrutins/page.tsx`)

- Absente du wireframe, conçue dans la DA. **Rendu serveur, filtres dans l'URL** : aucune donnée envoyée au navigateur, et chaque filtre a une adresse qu'on peut partager.
- **En-tête** : eyebrow « Assemblée nationale · 17e législature », grand titre serif « Scrutins » (88 px), une phrase d'intro.
- **Barre de filtres** entre deux filets d'encre :
  - recherche sans accents sur le titre ou le numéro, champ souligné, qui filtre pendant la frappe (`components/RechercheLive.tsx` : `?q=` réécrit après 250 ms, page remise à 1, sans JS le formulaire reste envoyable) ;
  - type : tous, votes solennels, sur l'ensemble d'un texte, motions de censure, amendements ;
  - résultat : tous, adoptés, rejetés.
  - Le filtre actif est en gras bleu, souligné en rouge.
- **Scrutins groupés par jour de séance**, sous une grande date serif (« 24 » + « MAR. NOV. 2026 »), qui reste visible au défilement sur desktop, comme l'agenda de la home.
- **Ligne d'un scrutin** :
  - « n° » et type en mono ; le type est encadré pour les votes solennels et les censures ;
  - titre serif (plus grand pour les votes solennels et les censures), qui se souligne en rouge au survol ;
  - verdict (carré granuleux, « Adopté » ou « Rejeté », chiffres colorés) ;
  - mini `VoteBar` avec l'étoile du seuil, puis une flèche.
- **Pagination** par 30 (« Plus récents » / « Plus anciens »).
- Une note en bas dit quels scrutins sont couverts (les 400 derniers, plus les votes solennels, les censures et les votes sur l'ensemble) et la date des données.
- Le paramètre `theme` des tuiles de thème est ignoré : il n'existe pas dans les données officielles.

### Textes (`app/textes/page.tsx`, `app/textes/[ref]/page.tsx`)

- Absents du wireframe, conçus dans la DA comme la liste des scrutins. **Pas de nouvelle donnée** : un texte est reconstruit à partir des scrutins qui citent le même dossier législatif (`lib/textes.ts`, lu une fois puis gardé en mémoire).
- **Statut** : « Adopté / Rejeté par l'Assemblée » d'après le dernier « vote sur l'ensemble », sinon « En discussion » (carré gris sable). Ce n'est pas la promulgation : le pied de page le dit.
- **Liste** : même en-tête et même barre de filtres que `/scrutins` (recherche en direct `RechercheLive`, sans accents ; filtre Statut dans l'URL), pages de 20. Chaque ligne : nombre de scrutins et période en mono, titre serif souligné en rouge au survol, statut, et à droite la jauge du vote sur l'ensemble (ou « Pas encore de vote sur l'ensemble »).
- **Fiche** : fil d'Ariane, titre serif, statut, quatre chiffres entre deux filets d'encre (scrutins, adoptés, rejetés, jours de vote) ; 01 · le vote sur l'ensemble (phrase serif + `VoteBar` + lien vers le scrutin) ; 02 · les amendements (voir ci-dessous) ; 03 · tous les scrutins par jour de séance, sans répéter le nom du texte ; carte « Source officielle » vers le dossier sur assemblee-nationale.fr.
- **Amendements** (`components/BlocAmendements.tsx`, données `lib/amendements.ts`) :
  - phrase serif « 1 914 amendements déposés, 179 adoptés (9 %) » ;
  - répartition par issue en **une barre granuleuse** (même objet que la composition de l'Assemblée) : adoptés (couleur « pour »), rejetés (« contre »), tombés (gris), retirés, non soutenus, irrecevables (encre), pas encore examinés ;
  - « Qui les dépose » : une jauge par groupe (plus Gouvernement et rapporteurs), la part adoptée en bleu « pour » ; « Où ils sont examinés » : séance publique puis commissions, avec une phrase qui explique la différence ;
  - « Ce que les amendements adoptés ont changé » : 8 par défaut, tous avec `?amendements=tous`. Chaque ligne : date, n°, lieu, article, exposé sommaire raccourci, signataires (lien vers la fiche si le député siège), cosignataires, lien vers le scrutin s'il y en a eu un, « Texte officiel ↗ ».
- Composants partagés avec les scrutins : `LigneScrutin` (ligne de liste) et `CartePapier` (lien interne ou externe selon `href`).

### Liste des députés (`app/deputes/page.tsx`)

- Absente du wireframe, conçue dans la DA, sur le modèle de la liste des scrutins : **rendu serveur, filtres dans l'URL**.
- **En-tête** : eyebrow, grand titre serif « Députés », phrase d'intro avec le nombre de députés en fonction.
- **Composition de l'Assemblée** : une barre granuleuse aux couleurs des groupes, proportionnelle aux sièges. Sa légende (couleur, sigle, effectif) **sert de filtre par groupe**, et les autres groupes s'estompent dans la barre.
- **Recherche** : le même moteur que la home (`trouverElus` : nom sans accents, code postal, département, groupe). Le bouton « Voir mon député » de la home renvoie ici. **Tri** : nom de famille (champ officiel `alpha`, exporté en `nomTri`), département, participation.
- **Grille de cartes** (1 à 4 colonnes, séparées par un filet) : portrait officiel avec marge papier, groupe en mono avec sa couleur, nom en serif qui se souligne en rouge au survol, circonscription, mini-jauge de participation. Pages de 48.
- Pied de page : définition de la participation et date des données.
- **Transition vers la fiche** (`components/Partage.tsx`, `<ViewTransition>` de React et View Transitions API, sans configuration dans Next 16) :
  - la carte, le portrait, le groupe et le nom sont des **éléments partagés** avec l'en-tête de la fiche (`elu-carte-<id>`, `elu-photo-<id>`…). Au clic, la mini-carte grandit jusqu'à l'en-tête et chaque élément rejoint sa place (520 ms, léger flou à mi-course) ;
  - l'ancienne page s'efface vite ; le reste de la fiche apparaît en fondu après l'atterrissage (`ficheIn`, retard de 0,3 s), pour que rien ne passe sous la carte en vol ;
  - le retour arrière joue le chemin inverse ;
  - sans support navigateur ou en reduced-motion, il n'y a aucune animation ; dans les tests (React stable), `Partage` rend simplement son contenu.

---

## Micro-interactions et transitions

Règle : des gestes courts (0,4 à 1,4 s), qui **disent quelque chose** (continuité, ordre de lecture, ordre de grandeur), jamais décoratifs pour eux-mêmes. Tout est coupé avec `prefers-reduced-motion`.

- **Éléments partagés entre pages** (`components/Partage.tsx`, `<ViewTransition>` de React, classe `morph` : 520 ms, léger flou à mi-course) :
  - carte député (`/deputes`) → en-tête de la fiche : carte, portrait, groupe, nom ;
  - titre d'un scrutin (`scrutin-titre-<n>`) depuis la carte de la home, une ligne de `/scrutins` (`LigneScrutin`, donc aussi `/textes`) ou les derniers votes d'une fiche député → titre de la page du scrutin ;
  - un même nom ne doit apparaître **qu'une fois par page**. C'est pour cela que la liste des écarts de la fiche député n'en porte pas.
  - L'ancienne page s'efface en 180 ms. Le contenu de la page d'arrivée apparaît en fondu après l'atterrissage (`ficheIn`, retard de 0,3 s), pour que rien ne passe sous l'élément en vol.
- **Hémicycle** : les 577 sièges s'allument un par un depuis la gauche (`.siege`, 1,3 ms d'écart par siège, environ 0,9 s en tout), dans l'ordre du vote : pour, abstention, contre, puis les sièges vides. **Fondu d'opacité seulement**, avec `fill-mode: backwards` : une animation d'échelle (`transform` et `transform-box: fill-box` sur les cercles SVG) décalait les sièges dans certains navigateurs, surtout au défilement, et restait appliquée après l'animation. Écartée.
- **Survol d'un siège de l'hémicycle** : chaque siège correspond à un vrai député. Les sièges sont rangés dans l'ordre pour, abstention, contre, non-votants, et groupe par groupe dans chaque position ; les effectifs viennent des listes nominatives, pour que la couleur soit toujours celle du vote du député.
  - Au survol, le siège est cerclé d'encre et la **carte du député apparaît à côté du curseur**, comme dans la liste du hero de la home (`components/ApercuCarte.tsx`, partagé). Un bandeau au-dessus de la carte indique « A voté pour » ou « S'est abstenue », avec « · contre son groupe » en rouge si le vote est atypique.
  - Le siège le plus proche du pointeur est choisi, ce qui est plus tolérant que viser un point de 5 px. Un clic ouvre la fiche du député.
  - Souris seulement : le tableau « Le vote de chaque député » donne la même information au clavier et aux lecteurs d'écran.
  - Les coordonnées des sièges sont arrondies : sinon `Math.cos` et `Math.sin` diffèrent au dernier chiffre entre le serveur et le navigateur, ce qui casse l'hydratation.
- **Barres de vote et jauges** : statiques. Écarté : un remplissage de gauche à droite au défilement (`.remplissage`).
- **Chiffres** (`components/Compteur.tsx`) : ils comptent jusqu'à leur valeur à l'arrivée à l'écran, une seule fois, en ralentissant à la fin. Utilisés pour le pour et le contre des cartes de la home, le « 530 / 577 » et le décompte des scrutins, et les chiffres et le total des écarts de la fiche. Le rendu serveur affiche la valeur finale (sans JS, référencement, tests), et les chiffres sont en `tabular-nums` pour ne pas trembler.
- Déjà en place auparavant : soulignement rouge au survol des titres, cartes qui se soulèvent, aperçu flottant dans la liste du hero, cartes qui sortent du dôme, tuiles de thème dont la forme grossit.

---

## Assistant « Demander à POPolitics » (`components/AskButton.tsx`, `app/api/assistant/route.ts`, wireframe p.10)

- **On doit comprendre que c'est de l'IA** :
  - une **présence** : un petit orbe granuleux vivant (morphs bleus et étoile blanche) qui respire au repos et s'accélère pendant la recherche ;
  - l'étiquette mono **« IA »** sur le bouton et dans le titre ;
  - le rappel « L'IA peut se tromper : vérifiez avec les sources ».
- **Bouton flottant** (toutes les pages) : **seulement la présence**, un petit orbe granuleux de 48 px, sans pilule ni texte. Il grossit légèrement au survol, et une petite étiquette mono « Demander à POPolitics · IA » glisse à sa gauche, au survol comme au focus clavier. Le nom accessible est « Demander à POPolitics, assistant IA ». Le bouton s'efface quand le panneau est ouvert. Écarté : la grande pilule marine avec le texte (trop massive).
- **Panneau** à droite (460 px, plein écran sur mobile) :
  - il glisse depuis la droite (`panneauIn`) ; la page reste visible derrière, sous un voile léger ;
  - Échap ou un clic sur le voile le ferment ;
  - la conversation est conservée d'une page à l'autre (composant dans le layout).
- **En-tête** :
  - aura grainy discrète, présence, titre serif « Assistant POPolitics » et « IA » ;
  - la promesse : « répond uniquement à partir des données officielles… ne donne pas de conseil de vote » ;
  - une puce mono « Vous consultez : <titre de la page> ».
- **Fil de la conversation** :
  - question de la personne : bloc encre, texte blanc, aligné à droite ;
  - réponse : texte simple à côté de la présence. Pendant la recherche, « Je cherche dans les données officielles… » ;
  - sous chaque réponse : sources en puces (pages du site, et sources officielles avec ↗), puis pouce haut et pouce bas (état local pour l'instant) ;
  - suggestions fixes selon la page (`lib/relances.ts`).
- **Saisie** : champ souligné (Entrée envoie, Maj+Entrée va à la ligne), bouton d'envoi carré `bleu-bouton`, quota « N questions restantes aujourd'hui · créez un compte ». Le quota est de 10 par jour, compté dans le navigateur (`localStorage`) ; une question restée sans réponse n'est pas décomptée.
- **Fonctionnement** : pas d'agent, **un seul appel à Mistral par question** (`lib/llm.ts`), en streaming (NDJSON : sources, puis texte, puis suggestions).
  - Le modèle suit la pile de l'équipe (`Popolitics/ia-service`) : **Mistral 7B en local via Ollama** par défaut, comme `ia-service/rag-an` (gratuit, sans clé), ou l'**API Mistral** si `MISTRAL_API_KEY` est fournie.
  - Réglages repris de `rag-an` : fenêtre de 8 192 tokens, température 0,1, réponse plafonnée à 1 200 tokens (un 7B peut boucler), modèle gardé chargé 30 min.
- **Les données officielles sont choisies par le code** (`lib/assistant.ts`) :
  - la page consultée (scrutin, fiche député ou texte) ;
  - les députés cités par leur nom ou par un code postal ;
  - les scrutins dont le titre recoupe la question (« votes solennels » et « censure » sont reconnus) ;
  - ces données sont envoyées avec la dernière question, dans des blocs `<donnees>`.
- **Consignes du modèle** (`SYSTEME`) : ne rien affirmer hors de ces blocs, expliquer la procédure en termes généraux, **neutralité stricte (aucun conseil de vote, refus aimable et renvoi vers le vote des groupes)**, français simple, 120 mots au plus, pas de markdown.
- **Configuration** : voir `frontend/.env.example`. Si Ollama ne tourne pas, ou si le modèle n'est pas téléchargé, la route renvoie `erreur: hors-ligne` et le panneau le dit, sans jamais inventer de réponse.
- **Suite logique** : quand `ia-service` exposera une route de chat (intégration Mistral prévue), `lib/llm.ts` pourra l'appeler à la place d'Ollama, sans toucher au panneau.
- À faire : enregistrer les avis (pouces) côté serveur (`POST /api/assistant/avis` du wireframe), appliquer le quota côté serveur et selon le compte. Écarté : l'API Claude (pas de clé dans le projet).

---

## Données et IA : solutions temporaires

**Tout ce qui suit est provisoire.** Ces solutions ont été mises en place pour développer et tester le front avec de vraies données, en attendant les services de la plateforme. **Elles ne sont pas l'architecture cible et ne doivent pas partir en production.**

### Cible (dépôts de l'organisation Popolitics)

| Besoin | Service cible | État au moment de l'écriture |
|---|---|---|
| Données (députés, scrutins, textes) | `data` (pipelines ETL Kestra, couches Bronze / Silver) → `data-service` (Django REST, datamarts AN, Sénat, Parlement européen) | Kestra tourne, aucun flow écrit ; `data-service` n'a que `/api/health/` |
| Assistant IA | `ia-service` (Django REST ; intégration Mistral prévue ; prototype `rag-an` : RAG sur les comptes rendus, Mistral 7B via Ollama) | Aucun fournisseur branché, pas de route de chat |
| Authentification, comptes, suivis | `auth-service` (JWT RS256) | Non branché côté front |

Le front devra appeler ces services côté serveur (rôle BFF de Next.js), et non lire des fichiers.

### Ce qui est temporaire dans `frontend/`

- **Données** :
  - `scripts/build-deputes.py` télécharge l'open data (AN AMO10 et Scrutins, data.gouv, La Poste) ;
  - il génère `lib/data/deputes.json`, `lib/data/fiches.json`, `lib/data/scrutins.json`, `lib/data/scrutins-index.json` et `lib/data/amendements.json` (un fichier par type de données, pas par enregistrement, pour que les données générées restent relisibles en PR), à lancer à la main ;
  - les modules `lib/elus.ts`, `lib/scrutins.ts` et `lib/textes.ts` lisent ces fichiers.
  - **À remplacer** par des appels à `data-service`. Les types (`Elu`, `ScrutinDetail`, `Texte`…) décrivent les champs dont l'interface a besoin, ce qui peut servir de contrat de départ pour l'API.
  - Calculs faits provisoirement côté front, qui reviendront au pipeline de données :
    - participation, taux d'alignement et écarts au groupe ;
    - position des groupes, recalculée à partir des votes ;
    - titres courts des scrutins ;
    - « En bref » (gabarit fixe) ;
    - rattachement commune → circonscription → code postal ;
    - partis et logos.
  - Données encore fictives : agenda (`lib/mock-accueil.ts`). Absents : thèmes.
  - **Amendements** : le script lit les 154 000 amendements de la législature (archive officielle de 378 Mo, 1 Go décompressé) et n'en garde que l'essentiel : compteurs par député dans `fiches.json`, les textes ayant une page dans `lib/data/amendements.json` (6,6 Mo, serveur seulement, lu sur disque une fois), et l'amendement de chaque scrutin dans son détail. Exposés et dispositifs sont convertis en texte brut et raccourcis. Les titres des textes viennent de l'archive des dossiers législatifs.
- **Assistant IA** :
  - `lib/llm.ts` appelle Mistral, en local via Ollama par défaut ou via l'API Mistral avec une clé ;
  - `lib/assistant.ts` choisit les données envoyées au modèle ;
  - le quota de questions est compté dans le navigateur.
  - **Rien n'est branché** : sans Ollama, l'assistant indique simplement qu'il ne répond pas.
  - **À remplacer** par un appel à `ia-service` (même format de réponse attendu par le panneau : sources, texte en streaming, suggestions). Le quota et les avis (pouces) relèvent aussi d'`ia-service` et d'`auth-service`.

Ce qui reste valable quelle que soit la source : les composants, la DA, les pages et le format des données attendu par l'interface.

