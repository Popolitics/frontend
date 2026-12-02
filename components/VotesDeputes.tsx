"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { VoteSwatch } from "@/components/ui/VoteBar";
import type { VotePosition } from "@/lib/votes";

export interface LigneVote {
  uid: number;
  nom: string;
  id: string | null;
  photo: string | null;
  groupe: string;
  groupeCouleur: string | null;
  position: VotePosition;
  /** group majority position when the MP votes differently */
  atypique: VotePosition | null;
  delegation: boolean;
}

const PAR_PAGE = 20;
const LIBELLE: Record<VotePosition, string> = { pour: "Pour", contre: "Contre", abstention: "Abstention", "non-votant": "Non-votant" };
const COULEUR: Record<VotePosition, string> = {
  pour: "text-vote-pour-text",
  contre: "text-vote-contre-text",
  abstention: "text-fg-muted",
  "non-votant": "text-fg-muted",
};
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * Each MP's vote (wireframe p.2): search by name, filters by group and
 * position, "atypical votes only" (≠ group majority), pages of 20.
 */
export default function VotesDeputes({ lignes, groupes }: { lignes: LigneVote[]; groupes: string[] }) {
  const [q, setQ] = useState("");
  const [groupe, setGroupe] = useState("");
  const [position, setPosition] = useState("");
  const [atypiques, setAtypiques] = useState(false);
  const [page, setPage] = useState(0);

  const filtres = useMemo(() => {
    const nq = norm(q.trim());
    return lignes.filter(
      (l) =>
        (!nq || norm(l.nom).includes(nq)) &&
        (!groupe || l.groupe === groupe) &&
        (!position || l.position === position) &&
        (!atypiques || l.atypique),
    );
  }, [lignes, q, groupe, position, atypiques]);
  const pages = Math.max(1, Math.ceil(filtres.length / PAR_PAGE));
  const p = Math.min(page, pages - 1);
  const vue = filtres.slice(p * PAR_PAGE, (p + 1) * PAR_PAGE);
  const reset = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(0);
  };

  const champ =
    "border-0 border-b-2 border-ink-950 bg-transparent px-0 py-2 text-[15px] text-fg outline-none focus-visible:border-deco";

  return (
    <div>
      <div className="flex flex-col gap-4 md:flex-row md:items-end">
        <label className="flex-1">
          <span className="sr-only">Rechercher un député</span>
          <input
            value={q}
            onChange={(e) => reset(setQ)(e.target.value)}
            placeholder="Rechercher un député"
            className={`w-full placeholder:text-fg-muted/70 ${champ}`}
          />
        </label>
        <label>
          <span className="sr-only">Groupe</span>
          <select value={groupe} onChange={(e) => reset(setGroupe)(e.target.value)} className={champ}>
            <option value="">Tous les groupes</option>
            {groupes.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Position</span>
          <select value={position} onChange={(e) => reset(setPosition)(e.target.value)} className={champ}>
            <option value="">Toutes les positions</option>
            {(Object.keys(LIBELLE) as VotePosition[]).map((k) => (
              <option key={k} value={k}>{LIBELLE[k]}</option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 pb-2 text-sm text-fg">
          <input
            type="checkbox"
            checked={atypiques}
            onChange={(e) => reset(setAtypiques)(e.target.checked)}
            className="size-4 accent-[var(--color-deco)]"
          />
          Votes atypiques uniquement
        </label>
      </div>

      <table className="mt-6 w-full border-t border-ink-950 text-left">
        <thead className="sr-only md:not-sr-only">
          <tr className="border-b border-border font-mono text-[11px] tracking-[0.06em] text-fg-muted uppercase">
            <th scope="col" className="py-2 font-normal">Député</th>
            <th scope="col" className="hidden py-2 font-normal md:table-cell">Groupe</th>
            <th scope="col" className="py-2 font-normal">Position</th>
          </tr>
        </thead>
        <tbody>
          {vue.map((l) => (
            <tr key={l.uid} className="border-b border-border">
              <td className="py-2.5 pr-3">
                <span className="flex items-center gap-3">
                  {l.photo ? (
                    <Image src={l.photo} alt="" width={32} height={40} unoptimized className="h-10 w-8 shrink-0 object-cover" />
                  ) : (
                    <span aria-hidden="true" className="h-10 w-8 shrink-0 bg-bg-subtle" />
                  )}
                  <span className="min-w-0">
                    {l.id ? (
                      <Link href={`/deputes/${l.id}`} className="font-serif text-[18px] leading-tight text-brand hover:underline hover:decoration-deco hover:underline-offset-4">
                        {l.nom}
                      </Link>
                    ) : (
                      <span className="font-serif text-[18px] leading-tight text-fg">{l.nom}</span>
                    )}
                    <span className="block font-mono text-[11px] text-fg-muted md:hidden">{l.groupe}</span>
                  </span>
                </span>
              </td>
              <td className="hidden py-2.5 pr-3 md:table-cell">
                <span className="inline-flex items-center gap-2 font-mono text-xs text-fg-muted">
                  {l.groupeCouleur && <span aria-hidden="true" className="size-2" style={{ backgroundColor: l.groupeCouleur }} />}
                  {l.groupe}
                </span>
              </td>
              <td className="py-2.5">
                <span className={`inline-flex items-center gap-1.5 text-sm font-medium ${COULEUR[l.position]}`}>
                  {l.position !== "non-votant" && <VoteSwatch position={l.position} className="size-2.5" />}
                  {LIBELLE[l.position]}
                </span>
                {l.delegation && <span className="ml-2 font-mono text-[11px] text-fg-muted">par délégation</span>}
                {l.atypique && (
                  <span className="mt-0.5 block font-mono text-[11px] text-deco">
                    Vote atypique : son groupe a voté {LIBELLE[l.atypique].toLowerCase()}
                  </span>
                )}
              </td>
            </tr>
          ))}
          {vue.length === 0 && (
            <tr>
              <td colSpan={3} className="py-6 text-sm text-fg-muted">Aucun député ne correspond à ces filtres.</td>
            </tr>
          )}
        </tbody>
      </table>

      <div className="mt-4 flex items-center justify-between gap-4 font-mono text-xs text-fg-muted">
        <p aria-live="polite">
          {filtres.length ? `${p * PAR_PAGE + 1}–${p * PAR_PAGE + vue.length} sur ${filtres.length}` : "0 résultat"}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={p === 0}
            onClick={() => setPage(p - 1)}
            className="border border-border px-3 py-1.5 text-fg enabled:hover:border-ink-950 disabled:opacity-40"
          >
            ← Précédents
          </button>
          <button
            type="button"
            disabled={p >= pages - 1}
            onClick={() => setPage(p + 1)}
            className="border border-border px-3 py-1.5 text-fg enabled:hover:border-ink-950 disabled:opacity-40"
          >
            Suivants →
          </button>
        </div>
      </div>
    </div>
  );
}
