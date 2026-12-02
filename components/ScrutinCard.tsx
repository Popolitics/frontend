import Link from "next/link";
import GrainyBlur, { type GrainyVariant } from "@/components/GrainyBlur";
import VoteBar, { SeuilEtoile } from "@/components/ui/VoteBar";
import Partage from "@/components/Partage";
import Compteur from "@/components/Compteur";
import { GRAIN } from "@/lib/paper";
import { RESULTAT_LABEL, type Decompte, type ResultatScrutin } from "@/lib/votes";

export interface ScrutinResume {
  id: string;
  date: string;
  type: string;
  titre: string;
  resultat: ResultatScrutin;
  decompte: Decompte;
  enBref: string;
  /**
   * Threshold to reach. Default: majority of votes cast (pour + contre).
   * E.g. motion of censure: absolute majority of the 577 seats (289).
   */
  seuil?: { voix: number; libelle: string };
  /** Bar reference (e.g. 577 seats) when it is not the number of voters. */
  base?: number;
}

const fmt = (n: number) => n.toLocaleString("fr-FR");

/**
 * Grainy blur dressing of the card, on a WHITE card (compared on /lab-grain):
 * - "halo": blurred grainy orb bleeding from the top-right corner, always on;
 * - "survol": the same orb, revealed (and growing) only on hover.
 */
export type Habillage = "halo" | "survol";

/** Orb colour follows the result: blue = adopted, red = rejected. */
export const ORBE_RESULTAT: Record<ResultatScrutin, GrainyVariant> = {
  adopte: "orbe-bleu",
  rejete: "orbe-rouge",
};

/**
 * "Cette semaine à l'Assemblée" card (wireframe p.1), white card with a
 * grainy blurred orb in the corner (design.md §6).
 * Reading order: the title (focal point, large serif), the verdict on one
 * line (« Adopté · 91 voix d'écart »), then the vote face to face (pour
 * left, contre right, figures above their end of the bar, star = votes
 * needed), then « En bref ». The orb colour echoes the verdict.
 * Rows are subgrid rows (the parent list spans 5 rows per card) so they
 * line up from one card to the next.
 * Hover: light lift + soft shadow, red underline drawn under the title.
 */
export default function ScrutinCard({
  scrutin,
  habillage = "halo",
  variant,
}: {
  scrutin: ScrutinResume;
  habillage?: Habillage;
  variant?: GrainyVariant;
}) {
  const { pour, contre, abstention } = scrutin.decompte;
  const seuil = scrutin.seuil ?? {
    voix: Math.floor((pour + contre) / 2) + 1,
    libelle: "majorité",
  };
  const unSeulCamp = contre === 0 && scrutin.base;
  // the margin, said in words: what makes the verdict
  // censure (measured against the seats): margin to the threshold;
  // otherwise pour vs contre
  const ecart = scrutin.base
    ? pour >= seuil.voix
      ? `${fmt(pour - seuil.voix)} voix au-dessus du seuil`
      : `${fmt(seuil.voix - pour)} voix manquantes`
    : `${fmt(Math.abs(pour - contre))} voix d'écart`;

  return (
    <article
      className="group relative row-span-5 grid grid-rows-subgrid gap-0 overflow-hidden border border-border bg-surface p-6 transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(.2,.8,.2,1)] hover:-translate-y-1 hover:shadow-[0_24px_40px_-24px_rgba(17,44,92,.35)] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      {/* Grainy orb from the corner, cropped by the card */}
      <div
        className={`pointer-events-none absolute -top-[50%] -right-[50%] aspect-square w-[115%] transition-[opacity,transform] duration-700 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none ${
          habillage === "survol"
            ? "scale-75 opacity-0 group-hover:scale-100 group-hover:opacity-100"
            : "opacity-90 group-hover:scale-110 group-hover:opacity-100"
        }`}
        style={{
          maskImage: "radial-gradient(closest-side, #000 38%, transparent)",
          WebkitMaskImage: "radial-gradient(closest-side, #000 38%, transparent)",
        }}
      >
        <GrainyBlur variant={variant ?? ORBE_RESULTAT[scrutin.resultat]} className="h-full w-full" />
      </div>

      {/* 1. context, quiet */}
      <p className="relative truncate font-mono text-[11px] tracking-[0.06em] text-fg-muted uppercase">
        {scrutin.date} · {scrutin.type}
      </p>

      {/* 2. focal point: what was voted */}
      <h3 className="relative mt-4 font-serif text-[26px] leading-[30px] text-brand">
        <Link href={`/scrutins/${scrutin.id}`} className="after:absolute after:inset-0">
          {/* shared with the ballot page title: morphs into it on click */}
          <Partage name={`scrutin-titre-${scrutin.id}`}>
            <span className="bg-[linear-gradient(var(--color-deco),var(--color-deco))] bg-[length:0%_2px] bg-[position:0_100%] bg-no-repeat transition-[background-size] duration-500 ease-out group-hover:bg-[length:100%_2px] motion-reduce:transition-none">
              {scrutin.titre}
            </span>
          </Partage>
        </Link>
      </h3>

      {/* 3. verdict, one line: grainy square in the orb colour + margin */}
      <p className="relative mt-3 flex items-center gap-2 text-[15px]">
        <span
          aria-hidden="true"
          className="relative size-2.5 shrink-0 overflow-hidden"
          style={{ backgroundColor: scrutin.resultat === "adopte" ? "var(--color-blue-500)" : "var(--color-red-500)" }}
        >
          <span className="absolute inset-0 mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
        </span>
        <span className="font-semibold text-fg">{RESULTAT_LABEL[scrutin.resultat]}</span>
        <span className="text-fg-muted">· {ecart}</span>
      </p>

      {/* 4. the vote, face to face: pour on the left, contre on the right,
          each figure right above its end of the bar; the star marks the
          votes needed: does the blue reach it? */}
      <div className="relative flex flex-col justify-end pt-6">
        <div className="flex items-baseline justify-between gap-3 font-serif text-[22px] leading-none">
          <span className="text-vote-pour-text">
            <Compteur valeur={pour} /> <span className="font-mono text-[11px] tracking-[0.06em] uppercase">pour</span>
          </span>
          {unSeulCamp ? (
            <span className="font-mono text-[11px] tracking-[0.06em] text-fg-muted uppercase">
              sur {fmt(scrutin.base!)} députés
            </span>
          ) : (
            <span className="text-vote-contre-text">
              <span className="font-mono text-[11px] tracking-[0.06em] uppercase">contre</span> <Compteur valeur={contre} />
            </span>
          )}
        </div>
        <VoteBar
          decompte={scrutin.decompte}
          base={scrutin.base}
          seuil={seuil.voix}
          showLegend={false}
          className="mt-4"
        />
        <p className="mt-2 flex items-center justify-between gap-3 font-mono text-[11px] text-fg-muted">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <SeuilEtoile className="size-2.5" />
            {seuil.libelle} : {fmt(seuil.voix)}
          </span>
          {!unSeulCamp && abstention > 0 && <span className="whitespace-nowrap">{fmt(abstention)} abst.</span>}
        </p>
      </div>

      {/* 5. en bref */}
      <p className="relative mt-5 self-start border-t border-dashed border-border pt-4 text-sm text-fg-muted">
        <span className="font-semibold text-fg">En bref</span> · {scrutin.enBref}
      </p>
    </article>
  );
}
