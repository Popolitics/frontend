/**
 * TEMPORARY data source (front-end development only): JSON files instead of
 * data-service. See design.md, « Données et IA : solutions temporaires ».
 *
 * SERVER ONLY: real ballots (scripts/build-deputes.py, open data of the
 * Assemblée nationale). Detail files are read from disk on demand, never
 * bundled; the index feeds the home page.
 */
import fs from "node:fs";
import { fichierDonnees } from "@/lib/fichier-donnees";
import index from "@/lib/data/scrutins-index.json";
import type { ScrutinResume } from "@/components/ScrutinCard";
import type { Amendement } from "@/lib/amendements";

export type CodeType = "SPS" | "SPO" | "MOC";

export interface GroupeVote {
  ref: string;
  nom: string;
  abrege: string;
  couleur: string | null;
  membres: number;
  position: "pour" | "contre" | "abstention" | null;
  /** MP uids without the "PA" prefix */
  pour: number[];
  contre: number[];
  abstention: number[];
  nonVotants: number[];
  delegation: number[];
}

export interface ScrutinDetail {
  /** official AN uid (VTANR5L17V<numero>): join key with the data lake */
  uid: string;
  numero: number;
  date: string;
  type: CodeType;
  typeLibelle: string;
  titre: string;
  titreCourt: string;
  sort: "adopté" | "rejeté";
  dossier: { libelle: string; ref: string } | null;
  demandeur: string | null;
  votants: number;
  exprimes: number;
  requis: number | null;
  decompte: { pour: number; contre: number; abstention: number; nonVotants: number };
  enBref: string;
  groupes: GroupeVote[];
  /** the amendment voted on, when the ballot is on one (matched by n° and day) */
  amendement?: Amendement | null;
}

type IndexItem = Pick<
  ScrutinDetail,
  "uid" | "numero" | "date" | "type" | "typeLibelle" | "titreCourt" | "sort" | "requis" | "decompte" | "enBref" | "votants"
>;

export const SCRUTINS_INDEX = index.scrutins as IndexItem[];
export const SCRUTINS_META = index.meta;

// Every ballot detail, by n°: read from disk on first use (5 MB, kept out of
// the bundles), then kept in memory.
let details: Record<string, ScrutinDetail> | null = null;
function tous(): Record<string, ScrutinDetail> {
  details ??= (JSON.parse(fs.readFileSync(fichierDonnees("scrutins.json"), "utf-8")) as { scrutins: Record<string, ScrutinDetail> })
    .scrutins;
  return details;
}

export function scrutinExiste(numero: number | string): boolean {
  return /^\d+$/.test(String(numero)) && Object.hasOwn(tous(), String(numero));
}

export function getScrutin(numero: string): ScrutinDetail | null {
  return scrutinExiste(numero) ? tous()[numero] : null;
}

const jjmm = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const jourMois = (d: string) => `${Number(d.slice(8, 10))} ${MOIS[Number(d.slice(5, 7)) - 1]}`;

/** Card type label: the kind of vote, more telling than "Scrutin public". */
function typeCarte(s: IndexItem) {
  if (s.type !== "SPO") return s.typeLibelle;
  const quoi = s.titreCourt.split(" · ")[0];
  return /^(Amendement|Sous-amendement|Article|Vote sur l'ensemble|Motion)/.test(quoi)
    ? quoi.replace(/ n° .*/, "")
    : "Scrutin public";
}

export function versCarte(s: IndexItem): ScrutinResume {
  const moc = s.type === "MOC";
  return {
    id: String(s.numero),
    date: jjmm(s.date),
    type: typeCarte(s),
    titre: s.titreCourt,
    resultat: s.sort === "adopté" ? "adopte" : "rejete",
    decompte: { pour: s.decompte.pour, contre: s.decompte.contre, abstention: s.decompte.abstention },
    enBref: s.enBref,
    ...(s.requis
      ? { seuil: { voix: s.requis, libelle: moc ? "majorité absolue" : "majorité" } }
      : {}),
    ...(moc ? { base: 577 } : {}),
  };
}

/**
 * "This week" on the home page: the last 7 days with ballots. The notable
 * ones first (censure, solemn votes, votes on a whole text), then the most
 * attended; 4 cards.
 */
export function scrutinsMarquants(n = 4) {
  const fin = SCRUTINS_INDEX[0]?.date;
  if (!fin) return { du: "", au: "", cartes: [] as ScrutinResume[] };
  const debut = new Date(new Date(fin).getTime() - 6 * 86400e3).toISOString().slice(0, 10);
  const semaine = SCRUTINS_INDEX.filter((s) => s.date >= debut);
  const poids = (s: IndexItem) =>
    (s.type === "MOC" ? 3e3 : s.type === "SPS" ? 2e3 : s.titreCourt.startsWith("Vote sur l'ensemble") ? 1e3 : 0) + s.votants;
  const choisis = [...semaine].sort((a, b) => poids(b) - poids(a)).slice(0, n);
  choisis.sort((a, b) => (b.date + String(b.numero).padStart(6, "0")).localeCompare(a.date + String(a.numero).padStart(6, "0")));
  const dates = choisis.map((s) => s.date).sort((a, b) => a.localeCompare(b));
  const [d0, d1] = [dates[0], dates[dates.length - 1]];
  // "du 24 au 26 novembre" (month said once when it is the same)
  const du = d0.slice(0, 7) === d1.slice(0, 7) ? String(Number(d0.slice(8, 10))) : jourMois(d0);
  return { du, au: jourMois(d1), cartes: choisis.map(versCarte) };
}
