/**
 * TEMPORARY data source (front-end development only): JSON file instead of
 * data-service. See design.md, « Données et IA : solutions temporaires ».
 *
 * SERVER ONLY (3 MB): MP detail data (scripts/build-deputes.py): latest
 * votes, alignment with the group, current mandates, amendments, and the
 * Assembly averages. Never import from a client component.
 * To replace with the API later (GET /api/deputes/<uid>/fiche).
 */
import data from "@/lib/data/fiches.json";
import type { Amendement } from "@/lib/amendements";
import type { VotePosition } from "@/lib/votes";

export type VoteFiche = {
  date: string;
  /** ballot n° (official uid: VTANR5L17V<numero>) */
  numero: number;
  titre: string;
  sort: string;
  solennel: boolean;
  position: VotePosition;
  groupe: VotePosition | null;
};

export type AmendementAdopte = Amendement & {
  /** legislative dossier ref (DLR5L17N…) */
  dossier: string;
  dossierTitre: string | null;
};

export type Fiche = {
  commission: { nom: string; qualite: string } | null;
  debutMandat: string;
  votesExprimes: number;
  alignement: number | null;
  nbEcarts: number;
  derniersVotes: VoteFiche[];
  derniersEcarts: VoteFiche[];
  activite: { date: string; type: string; qualite: string; organe: string }[];
  amendements: { deposes: number; cosignes: number; adoptes: number; derniersAdoptes: AmendementAdopte[] };
};

const FICHES = data.fiches as Record<string, Fiche>;

/** Assembly averages, for the « En chiffres » gauges. */
export const MOYENNES = data.moyennes;
export const FICHES_META = data.meta;

/** Detail data of an MP, by page id (see Elu.id). */
export function getFiche(id: string): Fiche | null {
  return Object.hasOwn(FICHES, id) ? FICHES[id] : null;
}

/** Page ids that have detail data (one per sitting MP). */
export const FICHES_IDS = Object.keys(FICHES);
