"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import DomeGallery from "@/components/reactbits/DomeGallery";
import ResultatsElus, { MAX_CARTES } from "@/components/ResultatsElus";
import { OrbButton } from "@/components/ui/OrbButton";
import Morph from "@/components/Morph";
import { ELUS, PARTIS_AVEC_LOGO, echantillonElus, trouverElus, type Elu } from "@/lib/elus";
import { GRAIN } from "@/lib/paper";

/**
 * Home hero (wireframe p.1): MP search. With no result, a gallery dome of
 * MPs; as soon as a name (or postal code) matches, the dome gives way to
 * the MP's ID card.
 */
const DOME_W = 750;
// < 540 (demo height): the dome's rows only cover ~82 % of its height,
// so the reference frame is tightened to have no gaps top and bottom.
const DOME_H = 410;

// Edge fade: wide on the sides, light top and bottom.
const EDGE_FADE: CSSProperties = {
  maskImage:
    "linear-gradient(to right, transparent 5%, #000 28%, #000 72%, transparent 95%), linear-gradient(to bottom, transparent 2%, #000 18%, #000 82%, transparent 98%)",
  maskComposite: "intersect",
  WebkitMaskImage:
    "linear-gradient(to right, transparent 5%, #000 28%, #000 72%, transparent 95%), linear-gradient(to bottom, transparent 2%, #000 18%, #000 82%, transparent 98%)",
  WebkitMaskComposite: "source-in",
};

// Edge blur: ONE backdrop-filter layer (each one re-blurs the moving dome
// every frame), its mask fades it in towards the left and right edges.
const EDGE_BLUR_MASK = "linear-gradient(to right, #000, transparent 22%, transparent 78%, #000)";
const EDGE_BLUR: CSSProperties = {
  backdropFilter: "blur(6px)",
  WebkitBackdropFilter: "blur(6px)",
  maskImage: EDGE_BLUR_MASK,
  WebkitMaskImage: EDGE_BLUR_MASK,
};

// Dome tiles: 175 in all. Party logos are slipped among the MP photos,
// one tile in LOGO_STEP (each party twice), never in a regular line.
const DOME_TILES = 175;
const LOGO_STEP = 9;

// Dome photos: soft and grainy, like the rest of the DA, but faces stay
// recognisable. PERFORMANCE: ONE filter on the whole dome and ONE static
// grain layer over it, never per tile (175 filters / blends per frame made
// the rotation drop to ~20 fps).
const DOME_FILTER = "blur(0.6px) saturate(0.82) contrast(0.96) brightness(1.03)";

export default function HeroElu() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const elus = useMemo(() => trouverElus(query), [query]);

  // Cards shown + exit phase. Kept in state (not derived) so the cards can
  // play their exit animation before unmounting, and the dome its
  // "resurfacing" (handled in the event handler, no effect).
  const [shown, setShown] = useState<Elu[]>([]);
  const [leaving, setLeaving] = useState(false);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // where the single card grows from when picked in the list (its preview)
  const [pickFrom, setPickFrom] = useState<DOMRect | null>(null);

  const onQueryChange = (v: string) => {
    setQuery(v);
    setPickFrom(null);
    const next = trouverElus(v);
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
    if (next.length) {
      setShown(next);
      setLeaving(false);
    } else if (shown.length) {
      setLeaving(true);
      leaveTimer.current = setTimeout(() => {
        setShown([]);
        setLeaving(false);
      }, 420);
    }
  };
  // Click on a dome photo: that MP's card comes out of the clicked tile.
  // Click on a party logo: the party's MPs (list).
  const onSelectTile = (src: string) => {
    const elu = ELUS.find((e) => e.photo === src);
    const parti = elu ? null : PARTIS_AVEC_LOGO.find((p) => p.logo === src);
    if (!elu && !parti) return;
    const q = elu ? elu.nom : parti!.nom;
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
    setPickFrom(null);
    setQuery(q);
    setShown(elu ? [elu] : trouverElus(q));
    setLeaving(false);
  };
  // List row click: that MP's card replaces the list, in the dome's place.
  const onPick = (elu: Elu, from: DOMRect | null) => {
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
    setPickFrom(from);
    setQuery(elu.nom);
    setShown([elu]);
    setLeaving(false);
  };
  const plunged = shown.length > 0 && !leaving;
  // One real MP per tile (all groups mixed), with the party logos slipped
  // in every LOGO_STEP tiles.
  const images = useMemo(() => {
    // each party twice, second round shifted by half: the same logo never
    // comes back nearby
    const P = PARTIS_AVEC_LOGO;
    const h = Math.ceil(P.length / 2);
    const ordre = [...P, ...P.slice(h), ...P.slice(0, h)].slice(
      0,
      Math.floor(DOME_TILES / LOGO_STEP),
    );
    const photos = echantillonElus(DOME_TILES - ordre.length).map((e) => ({ src: e.photo, alt: e.nom }));
    const out: { src: string; alt: string; contain?: boolean }[] = [];
    let l = 0;
    for (let i = 0; out.length < DOME_TILES; i++) {
      if (i % LOGO_STEP === 4 && l < ordre.length) {
        const p = ordre[l++];
        out.push({ src: p.logo!, alt: `Parti : ${p.nom}`, contain: true });
      } else if (photos.length) {
        out.push(photos.shift()!);
      } else break;
    }
    return out;
  }, []);

  // The dome is rendered at its native size (that of the React Bits demo,
  // where its density and curvature are right), then scaled to "cover"
  // the panel: the surplus on the left/right is cropped.
  const panelRef = useRef<HTMLElement>(null);
  const [domeScale, setDomeScale] = useState(0.8);
  useEffect(() => {
    const el = panelRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setDomeScale(Math.max(width / DOME_W, height / DOME_H));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    // Wireframe layout: 2 columns aligned on the H1 (items-start), the right
    // panel stretches to the full height of the left column (stretch).
    <section className="mx-auto grid max-w-7xl gap-8 overflow-x-clip px-4 py-12 md:px-8 md:py-16 lg:grid-cols-[1.65fr_1fr] lg:items-stretch lg:gap-14">
      <div className="flex flex-col">
        <h1 className="font-serif text-h1 text-brand md:text-h1-lg">
          Comprendre ce que décident vos élus. En toute clarté.
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-fg-muted">
          Les votes, les positions et l&apos;activité des 577 députés, mis à jour
          chaque jour à partir des données officielles de l&apos;Assemblée nationale.
        </p>
        {/* Search: light block, red moodboard star, editorial field */}
        <form
          action="/deputes"
          className="relative mt-8 overflow-hidden border border-sand-400/60 px-6 pt-6 pb-5 md:px-8 md:pt-7"
          onSubmit={(e) => {
            if (elus.length === 1) {
              e.preventDefault();
              router.push(`/deputes/${elus[0].id}`);
            } else if (elus.length > 1) {
              e.preventDefault();
              router.push(`/deputes?q=${encodeURIComponent(query.trim())}`);
            }
          }}
        >
          {/* Moodboard star: large, on the top-left corner (half cropped by
              the block), blurred and grainy. The grain is overlaid: invisible
              on the white background, visible only on the star. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-[26px] -left-[40px] h-[80px] w-[80px]"
          >
            <Morph
              name="etoile"
              color="var(--color-deco)"
              duration={16}
              className="absolute inset-0 h-full w-full"
              style={{ filter: "blur(2px)" }}
            />
            <span
              className="absolute inset-0 mix-blend-overlay"
              style={{ backgroundImage: GRAIN, opacity: 1 }}
            />
          </span>
          <div className="relative z-10 flex items-center">
            <label htmlFor="recherche-elu" className="font-serif text-[28px] leading-none text-brand md:text-[32px]">
              Trouver mon député
            </label>
          </div>
          <div className="relative mt-6 flex flex-col gap-4 sm:flex-row sm:items-end">
            <input
              id="recherche-elu"
              name="q"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Nom d'un élu ou code postal"
              autoComplete="off"
              className="w-full border-0 border-b-2 border-ink-950 bg-transparent px-0 pt-1 pb-2 text-xl text-fg outline-none placeholder:text-fg-muted/70 focus-visible:border-deco focus-visible:outline-none"
            />
            <OrbButton type="submit">Voir mon député</OrbButton>
          </div>
          <p aria-live="polite" className="relative mt-3 min-h-5 font-mono text-xs text-fg-muted">
            {!query && "Ex. : Tavernier, 69003, 33 ou RN"}
            {query.length >= 2 && elus.length === 0 && "Aucun élu trouvé pour l'instant."}
            {elus.length === 1 && `→ ${elus[0].nom}, ${elus[0].groupeAbrege}, ${elus[0].circonscription}`}
            {elus.length > 1 &&
              elus.length <= MAX_CARTES &&
              `→ ${elus.length} députés : ${elus.map((e) => e.nom).join(", ")}`}
            {elus.length > MAX_CARTES && `→ ${elus.length} députés, affinez avec un nom ou un code postal`}
          </p>
        </form>
      </div>

      {/* Right zone: same height as the left column, no frame: the dome
          floats on the page and its edges dissolve (blur + fade). */}
      {/* The panel does NOT crop: only the dome layer is cropped
          (overflow-hidden), the cards layer can overflow (hover). */}
      <aside ref={panelRef} className="relative z-10 min-h-[440px]">
        <div className="absolute inset-0 overflow-hidden">
          {/* Dome: always mounted, continuous rotation. Edges: transparency
              fade (mask) + progressive blur on top of it. */}
          <div
            className={`absolute inset-0 z-0 transition-[opacity,transform,filter,visibility] ease-[cubic-bezier(.2,.8,.2,1)] ${plunged ? "pointer-events-none invisible scale-[1.06] opacity-0 blur-sm delay-200 duration-700" : "visible scale-100 opacity-100 blur-0 delay-0 duration-500"}`}
            style={EDGE_FADE}
            aria-hidden={plunged ? true : undefined}
          >
            <div
              className="absolute top-1/2 left-1/2"
              style={{
                width: DOME_W,
                height: DOME_H,
                filter: DOME_FILTER,
                transform: `translate(-50%, -50%) scale(${domeScale})`,
              }}
            >
              <DomeGallery
                images={images}
                grayscale={false}
                showOverlays={false}
                autoRotateSpeed={4}
                overlayBlurColor="var(--color-bg)"
                imageBorderRadius="0px"
                onSelect={onSelectTile}
                openedImageBorderRadius="0px"
              />
            </div>
            {/* Grain: one static layer for the whole dome (does not rotate) */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-[4] mix-blend-overlay"
              style={{ backgroundImage: GRAIN, opacity: 0.8 }}
            />
            {/* Chrome sometimes leaves the last pixel of the 3D layers visible
                despite the mask: page-coloured strips hide it (invisible, these
                zones are already transparent). */}
            <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 z-[5] w-2 bg-bg" />
            <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 z-[5] w-2 bg-bg" />
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-[5] h-2 bg-bg" />
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-2 bg-bg" />
            {/* Progressive blur: stronger towards the edges */}
            <div className="pointer-events-none absolute inset-y-0 right-[3%] left-[3%]" style={EDGE_BLUR} />
          </div>
        </div>
        {/* Cards layer: not cropped, can leave the panel */}
        {shown.length > 0 && <ResultatsElus shown={shown} leaving={leaving} panelRef={panelRef} from={pickFrom} onPick={onPick} />}
      </aside>
    </section>
  );
}
