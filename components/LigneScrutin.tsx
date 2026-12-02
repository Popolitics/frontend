import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import VoteBar from "@/components/ui/VoteBar";
import Partage from "@/components/Partage";
import { GRAIN } from "@/lib/paper";
import type { SCRUTINS_INDEX } from "@/lib/scrutins";

type Item = (typeof SCRUTINS_INDEX)[number];
const fmt = (n: number) => n.toLocaleString("fr-FR");

/** One ballot: number and type, serif title, verdict + count, mini bar. */
/** `titre` overrides the short title (e.g. without the bill name on a bill page). */
export default function LigneScrutin({ s, titre }: { s: Item; titre?: string }) {
  const adopte = s.sort === "adopté";
  const fort = s.type !== "SPO";
  const moc = s.type === "MOC";
  return (
    <li className="border-b border-border last:border-b-0">
      <Link
        href={`/scrutins/${s.numero}`}
        className="group grid gap-x-8 gap-y-3 py-4 md:grid-cols-[1fr_200px] md:items-center"
      >
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-2 font-mono text-[11px] tracking-[0.06em] text-fg-muted uppercase">
            n° {s.numero}
            <span aria-hidden="true">·</span>
            <span className={fort ? "border border-ink-950 px-1.5 py-px text-fg" : ""}>{s.typeLibelle}</span>
          </span>
          <span
            className={`mt-1.5 block font-serif text-brand ${fort ? "text-[26px] leading-[30px]" : "text-[20px] leading-[25px]"}`}
          >
            {/* shared with the ballot page title: morphs into it on click */}
            <Partage name={`scrutin-titre-${s.numero}`}>
              <span className="bg-[linear-gradient(var(--color-deco),var(--color-deco))] bg-[length:0%_2px] bg-[position:0_100%] bg-no-repeat transition-[background-size] duration-500 group-hover:bg-[length:100%_2px] motion-reduce:transition-none">
                {titre ?? s.titreCourt}
              </span>
            </Partage>
          </span>
          <span className="mt-2 flex flex-wrap items-center gap-x-2 text-sm">
            <span
              aria-hidden="true"
              className="relative size-2.5 shrink-0 overflow-hidden"
              style={{ backgroundColor: adopte ? "var(--color-blue-500)" : "var(--color-red-500)" }}
            >
              <span className="absolute inset-0 mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
            </span>
            <span className="font-semibold text-fg">{adopte ? "Adopté" : "Rejeté"}</span>
            <span className="font-mono text-[11px] text-fg-muted">
              <span className="text-vote-pour-text">{fmt(s.decompte.pour)} pour</span>
              {!moc && (
                <>
                  {" · "}
                  <span className="text-vote-contre-text">{fmt(s.decompte.contre)} contre</span>
                  {s.decompte.abstention > 0 && ` · ${fmt(s.decompte.abstention)} abst.`}
                </>
              )}
              {moc && " · sur 577 députés"}
            </span>
          </span>
        </span>
        <span className="flex items-center gap-3">
          <VoteBar
            decompte={s.decompte}
            base={moc ? 577 : undefined}
            seuil={s.requis ?? undefined}
            showLegend={false}
            className="flex-1"
          />
          <ArrowRight size={16} aria-hidden="true" className="shrink-0 text-fg-muted transition-transform group-hover:translate-x-1 group-hover:text-brand" />
        </span>
      </Link>
    </li>
  );
}
