"use client";

import { useEffect, useRef, useState } from "react";
import GrainyBlur from "@/components/GrainyBlur";
import { GRAIN } from "@/lib/paper";

/**
 * « Activité » on the MP page: an editorial timeline of current mandates.
 * - Left: the date set like the ballot lists (big serif day, mono month).
 * - The rail draws itself as you scroll, in a blue→red grainy gradient;
 *   each node lights up (grainy colour square per kind of body) when the
 *   rail reaches it, and the row slides in.
 * - The most recent mandate carries a soft grainy orb: « le plus récent ».
 * Server render = final state (no JS, tests, reduced-motion: static).
 */

export type Mandat = { date: string; type: string; qualite: string; organe: string };

const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

/** One colour per kind of body, from the DA palette. */
function couleur(type: string) {
  if (type === "Commission") return "var(--color-blue-500)";
  if (type.startsWith("Commission") || type === "Office parlementaire") return "var(--color-navy-900)";
  if (type === "Mission d'information" || type === "Délégation") return "var(--color-red-500)";
  if (type === "Groupe") return "var(--color-red-700)";
  if (type === "Groupe d'études") return "#7FA6E0";
  return "var(--color-sand-400)";
}

export default function FriseActivite({ activite }: { activite: Mandat[] }) {
  const ol = useRef<HTMLOListElement>(null);
  const [anime, setAnime] = useState(false);
  const [progres, setProgres] = useState(1);
  const [allumes, setAllumes] = useState<boolean[]>(() => activite.map(() => true));

  useEffect(() => {
    const el = ol.current;
    if (!el || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const noeuds = [...el.querySelectorAll<HTMLElement>("[data-noeud]")];
    let raf = 0;
    const maj = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      // the rail tip follows a line at 65 % of the viewport height
      // …and completes once the whole timeline is on screen, or at the page
      // bottom (the last rows can never reach that line otherwise)
      const fin =
        r.bottom <= window.innerHeight * 0.92 ||
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
      const pointe = fin ? r.height + 16 : window.innerHeight * 0.65 - r.top;
      setProgres(Math.min(1, Math.max(0, pointe / r.height)));
      setAllumes(noeuds.map((n) => n.offsetTop + 8 <= pointe));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(maj);
    };
    setAnime(true);
    maj();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <ol ref={ol} className="relative mt-8">
      {/* rail: sand base + grainy gradient that draws itself */}
      <span aria-hidden="true" className="absolute top-3 bottom-3 left-[5rem] w-px bg-sand-200 md:left-[9.5rem]" />
      <span
        aria-hidden="true"
        className="absolute top-3 bottom-3 left-[calc(5rem-0.5px)] w-[2px] origin-top md:left-[calc(9.5rem-0.5px)]"
        style={{
          transform: `scaleY(${progres})`,
          background: "linear-gradient(180deg, var(--color-blue-500), #b9c4ff 55%, var(--color-red-500))",
        }}
      >
        <span className="absolute inset-0 mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
      </span>

      {activite.map((a, i) => {
        const on = allumes[i];
        const d = new Date(`${a.date}T12:00:00`);
        const c = couleur(a.type);
        const groupe = a.type === "Groupe";
        return (
          <li
            key={i}
            data-noeud
            className={`group relative grid grid-cols-[5rem_1fr] pb-10 last:pb-0 md:grid-cols-[9.5rem_1fr] ${
              anime ? "transition-[opacity,transform] duration-700 ease-[cubic-bezier(.2,.8,.2,1)]" : ""
            } ${anime && !on ? "translate-y-3 opacity-30" : "translate-y-0 opacity-100"}`}
          >
            {/* date, set like the ballot lists */}
            <p className="pr-4 text-right md:pr-6">
              <span className="block font-serif text-[32px] leading-none text-brand md:text-[40px]">{a.date.slice(8, 10)}</span>
              <span className="mt-1 block font-mono text-[11px] tracking-[0.06em] text-fg-muted uppercase">
                {MOIS[d.getMonth()]} {d.getFullYear()}
              </span>
            </p>

            {/* node */}
            <span aria-hidden="true" className="absolute top-3 left-[5rem] -translate-x-1/2 md:left-[9.5rem]">
              {i === 0 && (
                <span className="absolute top-1/2 left-1/2 size-24 -translate-x-1/2 -translate-y-1/2 opacity-70 [mask-image:radial-gradient(closest-side,#000_25%,transparent)]">
                  <GrainyBlur variant="orbe-bleu" className="h-full w-full" />
                </span>
              )}
              <span
                className={`relative block size-3.5 overflow-hidden border border-ink-950 transition-[background-color,transform] duration-500 group-hover:scale-125 ${
                  on ? "" : "bg-bg"
                }`}
                style={on ? { backgroundColor: c } : undefined}
              >
                <span className="absolute inset-0 mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
              </span>
            </span>

            {/* body */}
            <div className="min-w-0 pl-6 transition-transform duration-500 group-hover:translate-x-1 md:pl-10">
              <p className="flex flex-wrap items-center gap-2 font-mono text-[11px] tracking-[0.06em] text-fg-muted uppercase">
                <span className="border border-ink-950 px-1.5 py-px text-fg">{a.type}</span>
                {!groupe && <span>{a.qualite}</span>}
                {i === 0 && <span className="text-accent">· le plus récent</span>}
              </p>
              <p className="mt-2 max-w-3xl font-serif text-[24px] leading-[29px] text-brand md:text-[28px] md:leading-[33px]">
                <span className="bg-[linear-gradient(var(--color-deco),var(--color-deco))] bg-[length:0%_2px] bg-[position:0_100%] bg-no-repeat transition-[background-size] duration-500 group-hover:bg-[length:100%_2px] motion-reduce:transition-none">
                  {groupe ? `Rejoint le groupe ${a.organe}` : a.organe.charAt(0).toUpperCase() + a.organe.slice(1)}
                </span>
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
