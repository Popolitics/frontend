# POPolitics frontend

Interface web de POPolitics, en Next.js (rendu serveur et BFF) : députés, scrutins, textes et amendements de l'Assemblée nationale, à partir des données officielles.

La direction artistique, les choix d'interface et le détail de chaque page sont dans [`design.md`](design.md).

## Démarrer

Prérequis : Node 22 et pnpm (version fixée par `packageManager` dans `package.json`).

```bash
pnpm install
pnpm dev            # http://localhost:3000
```

| Commande | Rôle |
|---|---|
| `pnpm dev` | serveur de développement |
| `pnpm build` / `pnpm start` | build de production (`standalone`) et lancement |
| `pnpm lint` | ESLint |
| `pnpm test` / `pnpm test:coverage` | Jest + Testing Library (couverture envoyée à SonarCloud) |

Activer les hooks Git du dépôt (nom de branche et format des commits, voir `CONTRIBUTING.md` du dépôt `documentation`) :

```bash
git config core.hooksPath .githooks
```

## Organisation du code

```text
app/                  pages (App Router) et route API de l'assistant
components/           composants (PascalCase.tsx) ; components/ui = boutons, badges, barre de vote
lib/                  logique et accès aux données (kebab-case.ts)
lib/data/             JSON générés (5 fichiers), ne pas modifier à la main
scripts/              build-deputes.py : génère lib/data depuis l'open data
__tests__/            tests, rangés comme app/ et components/
design.md             direction artistique et spécification des pages
```

Les pages sont des composants serveur. Elles ne lisent jamais les JSON directement : elles passent par les fonctions de `lib/` (voir ci-dessous).

## Données : source temporaire et contrat

En attendant `data-service`, les données viennent de fichiers JSON générés depuis l'open data par `scripts/build-deputes.py`. Ce n'est pas l'architecture cible (voir `design.md`, « Données et IA : solutions temporaires »), mais tout est prévu pour la remplacer sans toucher aux pages.

### Régénérer les données

```bash
python3 scripts/build-deputes.py                  # téléchargements dans scripts/.cache (ignoré par Git)
DATA_ROOT=/data python3 scripts/build-deputes.py  # réutilise la couche bronze du datalake
```

Le script range ses téléchargements comme la **couche bronze** du dépôt `data` (`lib/config.py`) : `<DATA_ROOT>/AN/bronze/<fichier>`, avec le même nom de fichier quand le dépôt `data` ingère déjà la source (`scrutins.json.zip`). Pointé sur le datalake, il ne retélécharge rien.

| Fichier bronze | Source |
|---|---|
| `AN/bronze/amo10_deputes_actifs_mandats_actifs_organes.json.zip` | AN, députés en exercice, mandats et organes |
| `AN/bronze/scrutins.json.zip` | AN, scrutins publics (votes nominatifs) |
| `AN/bronze/amendements.json.zip` | AN, amendements (378 Mo) |
| `AN/bronze/dossiers_legislatifs.json.zip` | AN, dossiers législatifs (titres) |
| `REF/bronze/communes_circonscriptions_2017.xlsx` | data.gouv.fr, communes → circonscriptions |
| `REF/bronze/laposte_hexasmal.csv` | La Poste, codes postaux |

### Point d'accès unique : `lib/`

Pour brancher `data-service`, il suffit de réécrire le corps de ces fonctions (par des appels HTTP). Les types TypeScript décrivent les champs dont l'interface a besoin : c'est le contrat de départ de l'API.

| Module | Fonctions | Fichier aujourd'hui | Datamart cible (`17-data-model.md`) |
|---|---|---|---|
| `lib/elus.ts` | `ELUS`, `trouverElus` | `deputes.json` | `elus`, `groupes` |
| `lib/fiches.ts` | `getFiche`, `MOYENNES` | `fiches.json` | agrégats sur `votes`, `amendements` |
| `lib/scrutins.ts` | `getScrutin`, `SCRUTINS_INDEX` | `scrutins.json`, `scrutins-index.json` | `scrutins`, `votes` |
| `lib/textes.ts` | `getTextes`, `getTexte` | reconstruit depuis les scrutins | dossiers législatifs |
| `lib/amendements.ts` | `getAmendementsTexte` | `amendements.json` | `amendements` |

**Identifiants officiels partout**, pour joindre sans table de correspondance avec les tables silver et gold :

- député : `uid` = `PA…` (`acteur_ref`) ; l'`id` lisible (`thibault-bazin`) ne sert qu'aux URL ;
- groupe : `PO…` ;
- scrutin : `uid` = `VTANR5L17V<numero>` ;
- dossier législatif : `DLR5L17N…` ;
- amendement : `uid` = `AMANR5L17…`.

### Brancher le RAG (`ia-service`)

L'assistant (`app/api/assistant/route.ts`, `lib/assistant.ts`, `lib/llm.ts`) fait aujourd'hui une recherche simple dans ces JSON et appelle Mistral. Il n'est pas branché : sans Ollama ni clé, il l'indique. À terme, la route appellera `ia-service`, qui garde le même format de réponse (texte en streaming, sources, suggestions).

Les textes utiles à indexer sont déjà en texte brut et rattachés à un identifiant officiel, donc citables :

- amendements : exposé sommaire et dispositif (`uid` → page officielle et `/textes/<dossier>#amendements`) ;
- scrutins : intitulé officiel et « En bref » (`/scrutins/<numero>`) ;
- dossiers : titre (`/textes/<ref>`) ;
- députés : identité, groupe, circonscription (`/deputes/<id>`).

## Lancement avec Docker

L'image est construite en mode [`standalone`](https://nextjs.org/docs/app/api-reference/config/next-config-js/output) (voir `next.config.ts`) : elle contient uniquement le serveur Next.js et ses dépendances de production.

```bash
docker build -t popolitics-frontend .
docker run --rm -p 3000:3000 popolitics-frontend
```

Les variables `NEXT_PUBLIC_*` sont intégrées au bundle **au moment du build** : les passer en `--build-arg`. Les variables lues uniquement côté serveur (assistant : voir `.env.example`) se passent au lancement avec `-e NOM=valeur`.
