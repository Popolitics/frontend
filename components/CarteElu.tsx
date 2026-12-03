"use client";

import { useRef, useState, type PointerEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import GrainyBlur from "@/components/GrainyBlur";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { PAPER_TOOTH } from "@/lib/paper";
import type { Elu } from "@/lib/elus";

/**
 * MP card, matte paper style (design.md §6).
 * - halos = GrainyBlur (validated variant A): smooth, fine grain;
 * - paper: very subtle relief, just enough to make it feel matte;
 * - 3D tilt following the pointer + very light diffuse glow (never glossy);
 *   disabled with prefers-reduced-motion;
 * - square corners, no shadow at rest.
 */

const MAX_TILT = 10; // degrees

/**
 * `href`: the whole card becomes a link (mouse shortcut; the page shows a
 * real « Voir sa fiche » button next to it), with no button inside it.
 */
export default function CarteElu({ elu, href }: { elu: Elu; href?: string }) {
  // measured on the STATIC container (not the tilted card): the pointer
  // never leaves the area because of the tilt → no flicker at the edges.
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 30, active: false });

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduced) return;
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    setTilt({
      rx: (0.5 - y) * MAX_TILT * 2,
      ry: (x - 0.5) * MAX_TILT * 2,
      gx: x * 100,
      gy: y * 100,
      active: true,
    });
  };
  const onLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 30, active: false });
  };

  return (
    <div ref={ref} style={{ perspective: "900px" }} onPointerMove={onMove} onPointerLeave={onLeave}>
      <article
        aria-label={`Fiche de ${elu.nom}`}
        className="group/carte relative w-[280px] overflow-hidden border border-sand-400/50 bg-[#F4EFE8] text-fg"
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${tilt.active ? 1.02 : 1})`,
          transition: tilt.active
            ? "transform 120ms ease-out, box-shadow 200ms ease-out"
            : "transform 500ms cubic-bezier(.2,.8,.2,1), box-shadow 500ms ease-out",
          boxShadow: tilt.active ? "0 24px 40px -24px rgba(17,44,92,.35)" : "none",
          transformStyle: "preserve-3d",
        }}
      >
        {/* Halos: the validated GrainyBlur component (smooth, fine grain) */}
        <GrainyBlur variant="diagonale" className="h-[120px] w-full" />

        <div className="relative px-5 pb-5">
          {/* ID photo with a paper margin, straddling the halos; party logo
              opposite, stuck on the same line like a label */}
          <div className="-mt-[60px] flex items-end justify-between gap-3">
          <div className="relative h-[104px] w-[84px] shrink-0 border-[5px] border-[#F4EFE8] bg-[#F4EFE8]">
            <Image
              src={elu.photo}
              alt=""
              width={84}
              height={104}
              unoptimized
              className="h-full w-full object-cover"
            />
          </div>
          {elu.parti && <PartiBadge parti={elu.parti} />}
          </div>

          <p className="mt-3 text-label font-medium tracking-[0.08em] text-fg-muted uppercase">
            {elu.groupeCouleur && (
              <span
                aria-hidden="true"
                className="mr-2 inline-block size-2.5 align-[-1px]"
                style={{ width: 10, height: 10, backgroundColor: elu.groupeCouleur }}
              />
            )}
            {elu.groupe}
          </p>
          <h3 className="mt-1 font-serif text-[32px] leading-[34px] text-brand">{elu.nom}</h3>
          <p className="mt-1 text-sm text-fg-muted">{elu.civilite === "Mme" ? "Députée" : "Député"} · {elu.circonscription}</p>

          <div className="mt-4 flex items-end justify-between border-t border-dashed border-sand-400 pt-3">
            <div>
              <p className="text-label font-medium tracking-[0.08em] text-fg-muted uppercase">
                Participation aux scrutins
              </p>
              <p className="font-serif text-[40px] leading-none text-fg">{elu.participation ?? "—"} %</p>
            </div>
            <p className="font-mono text-xs text-fg-muted">mandat depuis {elu.depuis}</p>
          </div>

        </div>

        {/* Matte paper: subtle relief over the whole card */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 mix-blend-multiply"
          style={{ backgroundImage: PAPER_TOOTH, opacity: 0.18 }}
        />
        {/* Diffuse light following the pointer: soft, wide, never a reflection */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,.28), transparent 55%)`,
            opacity: tilt.active ? 1 : 0,
            mixBlendMode: "soft-light",
          }}
        />
        {/* whole card clickable, above the decorative layers */}
        {href && (
          <Link
            href={href}
            // mouse shortcut only: the visible « Voir sa fiche » button next to
            // the card is the keyboard / screen reader path
            tabIndex={-1}
            aria-hidden="true"
            className="absolute inset-0 z-10 cursor-pointer"
          />
        )}
      </article>
    </div>
  );
}

/**
 * Party logo, "stuck on" the card: white label with a fine border, square
 * corners, logo contained (never distorted). Parties without a free logo
 * (e.g. PS, regional parties): serif monogram in the same label.
 */
export function PartiBadge({ parti }: { parti: NonNullable<Elu["parti"]> }) {
  return (
    <div
      role="img"
      aria-label={`Parti : ${parti.nom}`}
      title={parti.nom}
      className="mb-1 flex h-[46px] max-w-[132px] min-w-[46px] items-center justify-center border border-sand-400/60 bg-white px-2.5 shadow-[0_6px_14px_-10px_rgba(17,44,92,.45)]"
    >
      {parti.logo ? (
        // eslint-disable-next-line @next/next/no-img-element -- hot-linked Commons thumbnail
        <img src={parti.logo} alt="" className="max-h-[28px] max-w-full object-contain" loading="lazy" />
      ) : (
        <span className="font-serif text-[20px] leading-none text-brand">{parti.abrege}</span>
      )}
    </div>
  );
}
