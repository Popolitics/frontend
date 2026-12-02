"use client";

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react";
import CarteElu from "@/components/CarteElu";
import { OrbLink } from "@/components/ui/OrbButton";
import { useApercuCarte } from "@/components/ApercuCarte";
import type { Elu } from "@/lib/elus";
import { useReducedMotion } from "@/lib/use-reduced-motion";

/** Beyond this, switch from cards (single / fan) to the compact list. */
export const MAX_CARTES = 3;

/**
 * MP search results in the hero's right panel.
 * - 1 to 3 MPs: cards that come out OF THE DOME'S DECK: each card starts
 *   from the actual position and size of a dome tile (that MP's tile if it
 *   is visible, otherwise the closest one) and grows into its place; the
 *   tile disappears from the dome. On exit, the card goes back into it.
 * - 4 MPs or more (department, group, frequent name…): scrollable compact
 *   list, with count and invitation to refine.
 */
export default function ResultatsElus({
  shown,
  leaving,
  panelRef,
  from,
  onPick,
}: {
  shown: Elu[];
  leaving: boolean;
  panelRef: RefObject<HTMLElement | null>;
  /** Screen rect the single card grows from (the list's hover preview). */
  from?: DOMRect | null;
  /** List row click: open that MP's card in the panel. */
  onPick?: (elu: Elu, from: DOMRect | null) => void;
}) {
  const reduced = useReducedMotion();
  const mode = shown.length > MAX_CARTES ? "liste" : "cartes";
  const [hovered, setHovered] = useState<string | null>(null);
  const cardRefs = useRef(new Map<string, HTMLDivElement>());
  // dome tile "taken" by each card (MP id → tile)
  const hiddenTiles = useRef(new Map<string, HTMLElement>());

  const restoreTiles = (keep: Set<string> = new Set()) => {
    hiddenTiles.current.forEach((t, id) => {
      if (keep.has(id)) return;
      t.style.opacity = "";
      hiddenTiles.current.delete(id);
    });
  };

  // Card flight: DOM measurements and direct style writes (no setState),
  // before paint, so the card never appears in its final position first.
  useLayoutEffect(() => {
    if (mode !== "cartes") return;
    const panel = panelRef.current;
    if (!panel) return;

    if (leaving) {
      shown.forEach((e) => {
        const el = cardRefs.current.get(e.id);
        if (el) el.style.animation = reduced ? "none" : "cardToDeck .45s cubic-bezier(.4,0,.2,1) both";
      });
      return;
    }

    // tiles of cards that are no longer shown go back into the dome
    restoreTiles(new Set(shown.map((e) => e.id)));

    const pr = panel.getBoundingClientRect();
    const tiles = [...panel.querySelectorAll<HTMLElement>(".item__image")].filter((t) => {
      const r = t.getBoundingClientRect();
      return r.width > 12 && r.left >= pr.left && r.right <= pr.right && r.top >= pr.top && r.bottom <= pr.bottom;
    });

    shown.forEach((e, i) => {
      const el = cardRefs.current.get(e.id);
      if (!el || el.dataset.flown === "1") return;
      el.dataset.flown = "1";
      el.style.opacity = "";
      if (reduced) return;

      const cr = el.getBoundingClientRect();
      const cx = cr.left + cr.width / 2;
      const cy = cr.top + cr.height / 2;
      // picked in the list: the card grows out of the hover preview
      if (from && shown.length === 1) {
        el.style.setProperty("--fx", `${from.left + from.width / 2 - cx}px`);
        el.style.setProperty("--fy", `${from.top + from.height / 2 - cy}px`);
        el.style.setProperty("--fs", `${from.width / cr.width}`);
        el.style.animation = "cardFromDeck .8s cubic-bezier(.2,.8,.2,1) both";
        return;
      }
      const taken = [...hiddenTiles.current.values()];
      const free = tiles.filter((t) => !taken.includes(t));
      const own = free.filter((t) => t.querySelector("img")?.getAttribute("src")?.endsWith(e.photo));
      const pool = own.length ? own : free;
      const dist = (t: HTMLElement) => {
        const r = t.getBoundingClientRect();
        return Math.hypot(r.left + r.width / 2 - cx, r.top + r.height / 2 - cy);
      };
      const tile = pool.sort((a, b) => dist(a) - dist(b))[0];

      if (!tile) {
        el.style.animation = `cardIn .7s cubic-bezier(.2,.8,.2,1) ${i * 110}ms both`;
        return;
      }
      const tr = tile.getBoundingClientRect();
      el.style.setProperty("--fx", `${tr.left + tr.width / 2 - cx}px`);
      el.style.setProperty("--fy", `${tr.top + tr.height / 2 - cy}px`);
      el.style.setProperty("--fs", `${Math.max(0.12, tr.width / cr.width)}`);
      el.style.animation = `cardFromDeck .9s cubic-bezier(.2,.8,.2,1) ${i * 120}ms both`;
      tile.style.transition = "opacity .2s";
      tile.style.opacity = "0";
      hiddenTiles.current.set(e.id, tile);
    });
  }, [shown, leaving, mode, panelRef, reduced, from]);

  // Tiles reappear once the cards are back in the deck: just before the
  // component unmounts (HeroElu removes it after 420 ms). No restore "on
  // unmount": React StrictMode would trigger it right after mount in dev.
  useEffect(() => {
    if (!leaving) return;
    const t = setTimeout(() => restoreTiles(), 380);
    return () => clearTimeout(t);
  }, [leaving]);
  useEffect(() => {
    if (mode === "liste") restoreTiles();
  }, [mode]);

  if (mode === "liste") return <ListeElus elus={shown} leaving={leaving} onPick={onPick} />;

  const n = shown.length;
  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 pt-8">
      {/* several MPs for one search (shared postal code): say why, quietly */}
      {n > 1 && (
        <p
          className={`absolute top-2 left-1/2 -translate-x-1/2 font-mono text-[11px] tracking-[0.06em] whitespace-nowrap text-fg-muted uppercase transition-opacity duration-300 ${leaving ? "opacity-0" : "opacity-100"}`}
        >
          {n} députés · plusieurs circonscriptions
        </p>
      )}
      <div className="relative flex h-[380px] w-full items-center justify-center">
        {shown.map((e, i) => {
          const off = i - (n - 1) / 2;
          const isHover = hovered === e.id;
          const fan =
            n === 1
              ? "none"
              : `translateX(${off * (n === 2 ? 150 : 118)}px) translateY(${Math.abs(off) * 14}px) rotate(${off * 6}deg) scale(0.8)`;
          // Lift: the card rises AND moves aside (outwards), so it gets
          // clear of the one covering it before passing in front.
          const side = off === 0 ? 0 : Math.sign(off);
          const lift =
            n > 1 && isHover
              ? `translate(${side * 34}px, -26px) rotate(${-off * 6}deg) scale(1.07)`
              : "none";
          return (
            // STATIC hit area: the fan placement does not move on hover, so
            // the pointer never "loses" the card (fixes the bottom flicker).
            <div
              key={e.id}
              className="absolute"
              style={{
                transform: fan,
                zIndex: isHover ? 50 : 10 + i,
                // front/back swap delayed: the card first gets clear (150 ms)
                // then passes in front; on leave, it goes back down before
                // going behind.
                transition: `z-index 0s linear ${isHover ? 150 : 260}ms`,
              }}
              onPointerEnter={() => setHovered(e.id)}
              onPointerLeave={() => setHovered(null)}
            >
              {/* Only this layer moves (lift) */}
              <div
                className="transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)]"
                style={{ transform: lift }}
              >
                <div
                  ref={(el) => {
                    if (el) cardRefs.current.set(e.id, el);
                    else cardRefs.current.delete(e.id);
                  }}
                  // hidden until the flight is set up (useLayoutEffect, before paint)
                  style={{ opacity: 0, transformOrigin: "center" }}
                >
                  <CarteElu elu={e} href={`/deputes/${e.id}`} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {/* ONE button, below the cards and above them in the stacking order
          (never hidden): the card being hovered, or the middle one */}
      {(() => {
        const cible = shown.find((e) => e.id === hovered) ?? shown[Math.floor((n - 1) / 2)];
        return (
          <div
            className={`relative z-[60] transition-opacity duration-300 ${leaving ? "pointer-events-none opacity-0" : "opacity-100"}`}
          >
            <OrbLink href={`/deputes/${cible.id}`} size="sm">
              {n > 1 ? `Voir la fiche de ${cible.nom}` : "Voir sa fiche"}
            </OrbLink>
          </div>
        );
      })()}
    </div>
  );
}

/**
 * Compact list for 4+ results: scrollable, staggered entry of the first rows.
 * Hovering a row pops a small card next to the cursor (useApercuCarte).
 * Clicking a row opens the full card in the panel, growing out of that
 * preview.
 */
function ListeElus({
  elus,
  leaving,
  onPick,
}: {
  elus: Elu[];
  leaving: boolean;
  onPick?: (elu: Elu, from: DOMRect | null) => void;
}) {
  const apercu = useApercuCarte();

  return (
    <div
      className={`absolute inset-0 z-20 flex flex-col pt-2 transition-opacity duration-300 ${leaving ? "opacity-0" : "opacity-100"}`}
    >
      <div className="flex items-baseline justify-between gap-4 border-b border-border pb-3">
        <p className="font-serif text-[28px] leading-none text-brand">
          {elus.length} députés
        </p>
        <p className="font-mono text-xs text-fg-muted">Affinez avec un nom ou un code postal</p>
      </div>
      <ul
        className="-mr-2 min-h-0 flex-1 overflow-y-auto pr-2"
        onPointerLeave={apercu.cacher}
        onScroll={apercu.cacher}
        style={{
          maskImage: "linear-gradient(to bottom, #000 calc(100% - 48px), transparent)",
          WebkitMaskImage: "linear-gradient(to bottom, #000 calc(100% - 48px), transparent)",
        }}
      >
        {elus.map((e, i) => (
          <li
            key={e.id}
            className="animate-[rowIn_.45s_cubic-bezier(.2,.8,.2,1)_both]"
            style={{ animationDelay: `${Math.min(i, 14) * 35}ms` }}
          >
            <Link
              href={`/deputes/${e.id}`}
              className="group flex items-center gap-3 border-b border-border/70 py-2.5 pr-1 transition-colors hover:bg-[#F4EFE8]"
              onPointerEnter={(ev) => apercu.montrer(e, ev)}
              onPointerMove={apercu.suivre}
              onClick={(ev) => {
                // new tab / window: keep the link's default behaviour
                if (!onPick || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
                ev.preventDefault();
                onPick(e, apercu.elu?.id === e.id ? apercu.rect() : null);
              }}
            >
              <Image src={e.photo} alt="" width={36} height={44} unoptimized className="h-11 w-9 shrink-0 object-cover" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-serif text-[19px] leading-tight text-brand">{e.nom}</span>
                <span className="block truncate font-mono text-[11px] text-fg-muted">
                  {e.groupeAbrege} · {e.circonscription}
                </span>
              </span>
              <ArrowRight
                size={16}
                aria-hidden="true"
                className="shrink-0 text-fg-muted transition-transform group-hover:translate-x-1 group-hover:text-brand"
              />
            </Link>
          </li>
        ))}
      </ul>
      {!leaving && apercu.rendu}
    </div>
  );
}
