/**
 * TEMPORARY data source (front-end development only): JSON files instead of
 * data-service. See design.md, « Données et IA : solutions temporaires ».
 *
 * SERVER ONLY: amendments of the 17th legislature (scripts/build-deputes.py,
 * open data of the Assemblée nationale, Amendements.json.zip). For every
 * bill that has a page (/textes/[ref]): counts by outcome, by group and by
 * body (séance or committee), and every adopted amendment.
 */
import fs from "node:fs";
import { fichierDonnees } from "@/lib/fichier-donnees";

export type EtatAmendement =
  | "adopte"
  | "rejete"
  | "tombe"
  | "non-soutenu"
  | "retire"
  | "irrecevable"
  | "en-attente"
  | "autre";

export interface Amendement {
  uid: string;
  numero: string;
  /** « Séance publique » or the committee */
  lieu: string;
  date: string;
  /** « ART. 13 », « APRÈS ART. 3 BIS »… */
  article: string | null;
  etat: EtatAmendement;
  /** official wording: « M. Muller et les membres du groupe RN » */
  signataires: string;
  /** MP page id when the author still sits */
  auteurId: string | null;
  groupe: string;
  couleur: string | null;
  cosignataires: number;
  /** « exposé sommaire », plain text, shortened */
  expose?: string;
  /** what it changes in the text, plain text, shortened (ballot page) */
  dispositif?: string;
  /** ballot n° when it was voted by public ballot */
  scrutin?: number | null;
}

export interface AmendementsTexte {
  ref: string;
  total: number;
  etats: Partial<Record<EtatAmendement, number>>;
  lieux: { nom: string; deposes: number; adoptes: number }[];
  groupes: { abrege: string; nom: string; couleur: string | null; deposes: number; adoptes: number }[];
  adoptes: Amendement[];
}

/** Outcome label and colour, in the order of the breakdown bar. */
export const ETATS: { id: EtatAmendement; label: string; couleur: string }[] = [
  { id: "adopte", label: "Adoptés", couleur: "var(--color-vote-pour)" },
  { id: "rejete", label: "Rejetés", couleur: "var(--color-vote-contre)" },
  { id: "tombe", label: "Tombés", couleur: "var(--color-vote-abstention)" },
  { id: "retire", label: "Retirés", couleur: "var(--color-sand-400)" },
  { id: "non-soutenu", label: "Non soutenus", couleur: "#C9BBA8" },
  { id: "irrecevable", label: "Irrecevables", couleur: "var(--color-ink-700)" },
  { id: "en-attente", label: "Pas encore examinés", couleur: "var(--color-sand-200)" },
  { id: "autre", label: "Autres", couleur: "var(--color-sand-200)" },
];

/** Official page of an amendment (the uid redirects to the readable URL). */
export const urlAmendement = (uid: string) => `https://www.assemblee-nationale.fr/dyn/17/amendements/${uid}`;

// Amendments of every bill, by dossier ref: read from disk on first use
// (6.6 MB, kept out of the bundles), then kept in memory.
let textes: Record<string, AmendementsTexte> | null = null;

export function getAmendementsTexte(ref: string): AmendementsTexte | null {
  textes ??= (JSON.parse(fs.readFileSync(fichierDonnees("amendements.json"), "utf-8")) as { textes: Record<string, AmendementsTexte> })
    .textes;
  return Object.hasOwn(textes, ref) ? textes[ref] : null;
}
