import Morph from "@/components/Morph";
import { POSITION_LABEL, type Decompte, type VotePosition } from "@/lib/votes";
import { GRAIN, PAPER_BG } from "@/lib/paper";

/**
 * Pour / contre / abstention breakdown, in the site's DA (design.md §2.4):
 * - segments in the vote colours (colour-blind safe, never the brand
 *   red/blue), filled like a halo (light on the left, deep on the right)
 *   and covered with the fine grain, separated by white hairlines;
 * - `base`: bar reference (e.g. 577 seats); the remainder is cream paper;
 * - `seuil`: number of votes to reach, marked by a fine ink line topped
 *   with the red star of the logo.
 * The bar is decorative: the figures are always written out.
 */

/** Halo fill of a vote colour (also used by the legend swatches). */
export const voteFill = (pos: VotePosition) => {
  const c = `var(--color-vote-${pos})`;
  return `radial-gradient(140% 260% at 0% 30%, color-mix(in srgb, ${c} 72%, white), ${c} 55%, color-mix(in srgb, ${c} 82%, black))`;
};

/** Small grainy swatch for legends. */
export function VoteSwatch({ position, className = "" }: { position: VotePosition; className?: string }) {
  return (
    <span aria-hidden="true" className={`relative inline-block size-3 overflow-hidden ${className}`} style={{ background: voteFill(position) }}>
      <span className="absolute inset-0 mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
    </span>
  );
}

/** Red star of the logo, small and slightly blurred (threshold marker). */
export function SeuilEtoile({ className = "" }: { className?: string }) {
  return (
    <Morph
      name="etoile"
      color="var(--color-deco)"
      duration={18}
      className={className}
      style={{ filter: "blur(0.3px)" }}
    />
  );
}

const ORDRE_BARRE: VotePosition[] = ["pour", "abstention", "non-votant", "contre"];

export default function VoteBar({
  decompte,
  showLegend = true,
  base,
  seuil,
  className = "",
}: {
  decompte: Decompte;
  showLegend?: boolean;
  base?: number;
  seuil?: number;
  className?: string;
}) {
  const parts: [VotePosition, number][] = [
    ["pour", decompte.pour],
    ["contre", decompte.contre],
    ["abstention", decompte.abstention],
  ];
  if (decompte.nonVotants) parts.push(["non-votant", decompte.nonVotants]);
  const sum = parts.reduce((s, [, n]) => s + n, 0);
  const total = Math.max(base ?? 0, sum) || 1;

  return (
    <div className={className}>
      <div className="relative" aria-hidden="true">
        <div className="relative flex h-3.5 w-full gap-[2px] overflow-hidden">
          {/* face to face: pour from the left, contre against the right
              end, abstention in between */}
          {[...parts]
            .sort(([a], [b]) => ORDRE_BARRE.indexOf(a) - ORDRE_BARRE.indexOf(b))
            .filter(([, n]) => n > 0)
            .map(([pos, n]) => (
              <span key={pos} style={{ width: `${(n / total) * 100}%`, background: voteFill(pos) }} />
            ))}
          {/* remainder up to the base (absent members…): cream paper */}
          {total > sum && (
            <span className="flex-1 shadow-[inset_0_0_0_1px_var(--color-sand-200)]" style={{ backgroundColor: PAPER_BG }} />
          )}
          {/* one grain layer over the whole bar (invisible on the white gaps) */}
          <span className="pointer-events-none absolute inset-0 mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
        </div>
        {seuil !== undefined && (
          <span
            className="absolute -top-[13px] -bottom-1.5 flex w-3 -translate-x-1/2 flex-col items-center"
            style={{ left: `${Math.min(100, (seuil / total) * 100)}%` }}
          >
            <SeuilEtoile className="size-2.5 shrink-0" />
            <span className="w-px flex-1 bg-ink-950" />
          </span>
        )}
      </div>
      {showLegend && (
        <p className="mt-2 font-mono text-sm text-fg-muted">
          {parts
            .filter(([pos]) => pos !== "non-votant")
            .map(([pos, n]) => `${n} ${POSITION_LABEL[pos].toLowerCase()}`)
            .join(" · ")}
        </p>
      )}
    </div>
  );
}
