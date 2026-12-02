/**
 * TEMPORARY data source (front-end development only): rebuilt from the local
 * ballot files instead of data-service. See design.md, « Données et IA :
 * solutions temporaires ».
 *
 * SERVER ONLY: bills (dossiers législatifs) rebuilt from the ballots that
 * reference them. Nothing new is downloaded: each ballot detail file carries
 * its dossier, so a bill is the set of ballots sharing a dossier ref. Read
 * once, then kept in memory.
 */
import { SCRUTINS_INDEX, getScrutin, type ScrutinDetail } from "@/lib/scrutins";

type IndexItem = (typeof SCRUTINS_INDEX)[number];

/** Where a bill stands, as far as the published ballots tell. */
export type Statut = "adopte" | "rejete" | "en-cours";

export interface Texte {
  ref: string;
  titre: string;
  statut: Statut;
  /** Latest « vote sur l'ensemble », if the Assembly has voted on the whole text. */
  ensemble: IndexItem | null;
  /** Ballots on this bill, most recent first. */
  scrutins: IndexItem[];
  adoptes: number;
  premier: string;
  dernier: string;
}

const estEnsemble = (s: IndexItem) => s.titreCourt.startsWith("Vote sur l'ensemble");
const recent = (a: IndexItem, b: IndexItem) =>
  b.date.localeCompare(a.date) || b.numero - a.numero;

let cache: Texte[] | null = null;

/** Every bill with at least one published ballot, most recently voted first. */
export function getTextes(): Texte[] {
  if (cache) return cache;
  const parRef = new Map<string, { titre: string; scrutins: IndexItem[] }>();
  for (const s of SCRUTINS_INDEX) {
    const d: ScrutinDetail["dossier"] = getScrutin(String(s.numero))?.dossier ?? null;
    if (!d) continue;
    const t = parRef.get(d.ref) ?? { titre: d.libelle, scrutins: [] };
    t.scrutins.push(s);
    parRef.set(d.ref, t);
  }
  cache = [...parRef].map(([ref, { titre, scrutins }]) => {
    scrutins.sort(recent);
    const ensemble = scrutins.find(estEnsemble) ?? null;
    return {
      ref,
      titre,
      statut: ensemble ? (ensemble.sort === "adopté" ? "adopte" : "rejete") : "en-cours",
      ensemble,
      scrutins,
      adoptes: scrutins.filter((s) => s.sort === "adopté").length,
      premier: scrutins[scrutins.length - 1].date,
      dernier: scrutins[0].date,
    } satisfies Texte;
  });
  cache.sort((a, b) => b.dernier.localeCompare(a.dernier) || b.scrutins.length - a.scrutins.length);
  return cache;
}

/** Dossier refs look like DLR5L17N54608: anything else is a 404. */
export function getTexte(ref: string): Texte | null {
  if (!/^[A-Z0-9]+$/.test(ref)) return null;
  return getTextes().find((t) => t.ref === ref) ?? null;
}

export const STATUTS: Record<Statut, { label: string; couleur: string }> = {
  adopte: { label: "Adopté par l'Assemblée", couleur: "var(--color-blue-500)" },
  rejete: { label: "Rejeté par l'Assemblée", couleur: "var(--color-red-500)" },
  "en-cours": { label: "En discussion", couleur: "var(--color-sand-400)" },
};
