"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import CarteElu from "@/components/CarteElu";
import type { Elu } from "@/lib/elus";
import { useReducedMotion } from "@/lib/use-reduced-motion";

/**
 * Small MP card that pops next to the cursor (to its right, or to its left
 * when there is no room), follows it with a light spring and sways with the
 * speed (design.md: home result list, hemicycle seats).
 *
 * const apercu = useApercuCarte();
 * onPointerMove → apercu.montrer(elu, event, bandeau?) / apercu.suivre(event)
 * onPointerLeave → apercu.cacher(); render {apercu.rendu} anywhere.
 */

const SCALE = 0.56; // card 280 px wide → ~157 px
const W = 280 * SCALE;
const GAP = 22;

type Pointeur = { clientX: number; clientY: number; pointerType?: string };

export function useApercuCarte() {
  const reduced = useReducedMotion();
  const [apercu, setApercu] = useState<{ elu: Elu; bandeau?: ReactNode } | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const target = useRef({ x: 0, y: 0 });
  const pos = useRef({ x: 0, y: 0, rot: 0, init: false });
  const raf = useRef<number | null>(null);

  const place = () => {
    const el = boxRef.current;
    if (!el) return;
    const p = pos.current;
    const left = p.x + GAP + W > window.innerWidth - 8;
    const x = left ? p.x - GAP - W : p.x + GAP;
    el.style.transform = `translate3d(${x}px, ${p.y - 60}px, 0) rotate(${p.rot}deg)`;
  };

  const tick = () => {
    const p = pos.current;
    const t = target.current;
    const dx = t.x - p.x;
    p.x += dx * 0.2;
    p.y += (t.y - p.y) * 0.2;
    // sway: tilts with the horizontal speed, then settles back
    p.rot += (Math.max(-9, Math.min(9, dx * 0.35)) - p.rot) * 0.18;
    place();
    const still = Math.abs(dx) < 0.3 && Math.abs(t.y - p.y) < 0.3 && Math.abs(p.rot) < 0.05;
    raf.current = still ? null : requestAnimationFrame(tick);
  };

  const suivre = (e: Pointeur) => {
    if (e.pointerType === "touch") return;
    target.current = { x: e.clientX, y: e.clientY };
    if (!pos.current.init || reduced) {
      pos.current = { x: e.clientX, y: e.clientY, rot: 0, init: true };
      place();
      return;
    }
    if (raf.current === null) raf.current = requestAnimationFrame(tick);
  };

  const montrer = (elu: Elu, e: Pointeur, bandeau?: ReactNode) => {
    if (e.pointerType === "touch") return;
    suivre(e);
    setApercu((cur) => (cur?.elu.id === elu.id ? cur : { elu, bandeau }));
  };

  const cacher = () => {
    setApercu(null);
    pos.current.init = false;
  };

  useEffect(
    () => () => {
      if (raf.current !== null) cancelAnimationFrame(raf.current);
    },
    [],
  );
  // the box mounts after the first pointer move: place it right away
  useLayoutEffect(() => {
    if (apercu) place();
  }, [apercu]);

  const rendu =
    apercu && typeof document !== "undefined"
      ? createPortal(
          // position (spring + sway) written directly by rAF on this box;
          // the inner layer plays the pop on each new MP (key)
          <div ref={boxRef} aria-hidden="true" className="pointer-events-none fixed top-0 left-0 z-[60]" style={{ width: W }}>
            <div
              key={apercu.elu.id}
              className="origin-left animate-[previewPop_.5s_cubic-bezier(.2,.8,.2,1)_both] motion-reduce:animate-none"
              style={{ width: W }}
            >
              {apercu.bandeau}
              {/* zoom (not transform): the box takes the reduced size */}
              <div className="shadow-[0_24px_40px_-24px_rgba(17,44,92,.45)]" style={{ zoom: SCALE, width: 280 }}>
                <CarteElu elu={apercu.elu} />
              </div>
            </div>
          </div>,
          document.body,
        )
      : null;

  return {
    elu: apercu?.elu ?? null,
    montrer,
    suivre,
    cacher,
    rendu,
    /** screen rect of the card (to grow the full card out of it) */
    rect: () => boxRef.current?.querySelector("article")?.getBoundingClientRect() ?? null,
  };
}
