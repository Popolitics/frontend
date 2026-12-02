"use client";

import { useMemo, useRef, useState, type PointerEvent } from "react";
import { useRouter } from "next/navigation";
import { useApercuCarte } from "@/components/ApercuCarte";
import { ELUS } from "@/lib/elus";

/**
 * Hemicycle of the 577 seats, one dot per MP, coloured by position: pour
 * from the left, then abstention, contre, non-votants, absents on the right
 * (pale). Read at a glance: how much blue, how much orange, how many empty
 * seats.
 * With `sieges` (MP uids in seat order), hovering a seat pops that MP's
 * card next to the cursor (same preview as the home result list), with how
 * they voted; a click opens their page. Mouse only: the same information is
 * in the « vote de chaque député » table for keyboards and screen readers,
 * so the drawing stays aria-hidden.
 * No grain layer (grey rectangle over coloured backgrounds), no transform
 * animation on the circles (displaced seats in some engines): opacity only.
 */

const SIEGES = 577;
const RANGS = 11;
const R_MIN = 0.36;
const R = 0.024;

type Siege = { x: number; y: number; a: number };

// seats per row proportional to the row radius, total = 577
function sieges(): Siege[] {
  const radii = Array.from({ length: RANGS }, (_, i) => R_MIN + ((1 - R_MIN) * i) / (RANGS - 1));
  const total = radii.reduce((s, r) => s + r, 0);
  const counts = radii.map((r) => Math.floor((SIEGES * r) / total));
  let reste = SIEGES - counts.reduce((s, n) => s + n, 0);
  for (let i = RANGS - 1; reste > 0; i = (i + RANGS - 1) % RANGS, reste--) counts[i]++;
  const out: Siege[] = [];
  radii.forEach((r, i) => {
    const n = counts[i];
    for (let k = 0; k < n; k++) {
      const a = Math.PI - (Math.PI * k) / (n - 1); // π (left) → 0 (right)
      // rounded: Math.cos/sin can differ on the last digit between the
      // server (Node) and the browser → hydration mismatch
      out.push({ x: Math.round(r * Math.cos(a) * 1e4) / 1e4, y: Math.round(r * Math.sin(a) * 1e4) / 1e4, a });
    }
  });
  // fill order: by angle, from the left
  return out.sort((p, q) => q.a - p.a);
}
const SEATS = sieges();

const COULEURS = {
  pour: "var(--color-vote-pour)",
  abstention: "var(--color-vote-abstention)",
  contre: "var(--color-vote-contre)",
  nonVotants: "var(--color-sand-400)",
  absents: "var(--color-sand-200)",
} as const;
type Cle = keyof typeof COULEURS;

const ELU_PAR_UID = new Map(ELUS.map((e) => [Number(e.uid.replace("PA", "")), e]));

function libelle(pos: Cle, f: boolean) {
  if (pos === "pour") return "A voté pour";
  if (pos === "contre") return "A voté contre";
  if (pos === "abstention") return f ? "S'est abstenue" : "S'est abstenu";
  return "N'a pas pris part au vote";
}

export default function Hemicycle({
  pour,
  contre,
  abstention,
  nonVotants,
  sieges: uids,
  atypiques = [],
  className = "",
}: {
  pour: number;
  contre: number;
  abstention: number;
  nonVotants: number;
  /** MP uids (without "PA") in seat order: pour, abstention, contre, non-votants */
  sieges?: number[];
  /** uids who voted differently from their group's majority */
  atypiques?: number[];
  className?: string;
}) {
  const router = useRouter();
  const apercu = useApercuCarte();
  const svgRef = useRef<SVGSVGElement>(null);
  const [survol, setSurvol] = useState<number | null>(null);

  const parts: [Cle, number][] = [
    ["pour", pour],
    ["abstention", abstention],
    ["contre", contre],
    ["nonVotants", nonVotants],
  ];
  const absents = Math.max(0, SIEGES - parts.reduce((s, [, n]) => s + n, 0));
  parts.push(["absents", absents]);
  const positions: Cle[] = parts.flatMap(([k, n]) => Array<Cle>(n).fill(k));
  const atyp = useMemo(() => new Set(atypiques), [atypiques]);

  // nearest seat under the pointer (more forgiving than hitting a 5 px dot)
  const siegeSous = (e: PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return null;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    let best = -1;
    let d = 0.05; // max distance, in seat units (~2 radii)
    SEATS.forEach((s, i) => {
      const di = Math.hypot(s.x - pt.x, -s.y - pt.y);
      if (di < d) {
        d = di;
        best = i;
      }
    });
    return best >= 0 && uids && best < uids.length ? best : null;
  };

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    if (!uids || e.pointerType === "touch") return;
    const i = siegeSous(e);
    const elu = i === null ? undefined : ELU_PAR_UID.get(uids[i]);
    if (i === null || !elu) {
      setSurvol(null);
      apercu.cacher();
      return;
    }
    setSurvol(i);
    const pos = positions[i];
    const f = elu.civilite === "Mme";
    apercu.montrer(
      elu,
      e,
      <p className="mb-1.5 flex items-center gap-1.5 bg-surface/95 px-2 py-1 font-mono text-[10px] tracking-[0.04em] text-fg uppercase shadow-[0_6px_14px_-10px_rgba(17,44,92,.45)]">
        <span aria-hidden="true" className="size-2 shrink-0" style={{ backgroundColor: COULEURS[pos] }} />
        {libelle(pos, f)}
        {atyp.has(uids[i]) && <span className="text-deco">· contre son groupe</span>}
      </p>,
    );
  };

  const quitter = () => {
    setSurvol(null);
    apercu.cacher();
  };

  const s = survol === null ? null : SEATS[survol];
  const eluSurvol = survol !== null && uids ? ELU_PAR_UID.get(uids[survol]) : undefined;

  return (
    <div aria-hidden="true" className={`relative ${className}`}>
      <svg
        ref={svgRef}
        viewBox="-1.04 -1.04 2.08 1.1"
        className={`block h-auto w-full ${survol !== null ? "cursor-pointer" : ""}`}
        onPointerMove={onMove}
        onPointerLeave={quitter}
        onClick={() => eluSurvol && router.push(`/deputes/${eluSurvol.id}`)}
      >
        {SEATS.map((seat, i) => (
          <circle
            key={i}
            className="siege"
            style={{ animationDelay: `${120 + i * 1.3}ms` }}
            cx={seat.x}
            cy={-seat.y}
            r={R}
            fill={COULEURS[positions[i] ?? "absents"]}
          />
        ))}
        {/* hovered seat: ink ring around it */}
        {s && (
          <circle
            cx={s.x}
            cy={-s.y}
            r={R * 1.9}
            fill="none"
            stroke="var(--color-ink-950)"
            strokeWidth={0.008}
            pointerEvents="none"
          />
        )}
      </svg>
      {apercu.rendu}
    </div>
  );
}
