/**
 * POPolitics visual signature (design.md §5): heavily blurred colour halos
 * plus a fine grain. Validated variant A. Same values as the
 * "Grainy Blur" component in Figma.
 *
 * Decorative only: never behind long text, tables or forms.
 */

import Morph from "@/components/Morph";
import { GRAIN } from "@/lib/paper";
import type { MorphName } from "@/lib/morphs";

export type GrainyVariant =
  | "drapeau"
  | "diagonale"
  | "horizon"
  | "eclat"
  | "coins"
  | "brume"
  | "maree"
  | "orbe-bleu"
  | "bleu-bouton"
  | "orbe-rouge";

/** Blue-white-red blends (white always sits between blue and red → no purple). */
export const BBR_VARIANTS: { id: GrainyVariant; label: string }[] = [
  { id: "drapeau", label: "Drapeau fondu" },
  { id: "diagonale", label: "Diagonale" },
  { id: "horizon", label: "Horizon" },
  { id: "eclat", label: "Éclat blanc" },
  { id: "coins", label: "Coins opposés" },
  { id: "brume", label: "Brume pastel" },
  { id: "maree", label: "Marée" },
];

// [colour, x, y, width, height, opacity, shape] in Figma px, on a 452×396 frame.
// The shape comes from the morph library (lib/morphs.ts).
type Halo = [string, number, number, number, number, number, MorphName];

const FRAME_W = 452;
const FRAME_H = 396;

const VARIANTS: Record<GrainyVariant, { bg: string; halos: Halo[] }> = {
  // Three vertical bands that blend into each other
  drapeau: {
    bg: "#F7F3EE",
    halos: [
      ["#2F52FF", -100, -60, 300, 520, 1, "organique"],
      ["#1C30DA", -140, 140, 240, 300, 0.85, "goutte"],
      ["#7FA6E0", 80, -40, 160, 480, 0.9, "petale"],
      ["#FFFFFF", 165, -60, 120, 520, 0.95, "petale"],
      ["#F2A39C", 230, -40, 160, 480, 0.9, "petale"],
      ["#FF2020", 270, -60, 300, 520, 1, "organique"],
      ["#C41E2C", 360, 200, 220, 260, 0.8, "orbe"],
    ],
  },
  // Blue bottom left → white diagonal → red top right
  diagonale: {
    bg: "#F4F1EC",
    halos: [
      ["#2F52FF", -120, 120, 440, 380, 1, "haricot"],
      ["#7FA6E0", 20, 60, 280, 240, 0.9, "nuage"],
      ["#FFFFFF", 120, 80, 220, 200, 0.95, "orbe"],
      ["#F2A39C", 200, 40, 260, 220, 0.9, "goutte"],
      ["#FF2020", 180, -140, 440, 380, 1, "organique"],
      ["#1C30DA", -60, 260, 240, 200, 0.8, "orbe"],
    ],
  },
  // Blue sky, white horizon, red ground
  horizon: {
    bg: "#F6F2ED",
    halos: [
      ["#2F52FF", -120, -180, 700, 340, 1, "nuage"],
      ["#7FA6E0", -40, 40, 560, 160, 0.9, "ovale"],
      ["#FFFFFF", -60, 150, 580, 110, 0.95, "ovale"],
      ["#F2A39C", -40, 210, 560, 160, 0.9, "ovale"],
      ["#FF2020", -100, 260, 680, 320, 1, "nuage"],
    ],
  },
  // White burst at the centre, blue and red pressing in on it
  eclat: {
    bg: "#F7F4F0",
    halos: [
      ["#2F52FF", -160, -100, 400, 380, 1, "organique"],
      ["#1C30DA", -140, 200, 320, 280, 0.9, "orbe"],
      ["#7FA6E0", 40, -40, 200, 220, 0.85, "goutte"],
      ["#FF2020", 220, -80, 400, 380, 1, "organique"],
      ["#C41E2C", 240, 220, 300, 260, 0.9, "goutte"],
      ["#F2A39C", 220, 180, 200, 200, 0.85, "nuage"],
      ["#FFFFFF", 140, 100, 180, 180, 1, "orbe"],
    ],
  },
  // Red top left, blue bottom right (moodboard tile 02)
  coins: {
    bg: "#EFEEEC",
    halos: [
      ["#FF2020", -140, -140, 400, 380, 1, "organique"],
      ["#F2A39C", 20, 0, 260, 220, 0.9, "nuage"],
      ["#FFFFFF", 120, 110, 200, 180, 0.95, "orbe"],
      ["#7FA6E0", 200, 160, 260, 220, 0.9, "goutte"],
      ["#2F52FF", 200, 160, 400, 360, 1, "organique"],
    ],
  },
  // Pastels: powder blue, pink, a touch of white
  brume: {
    bg: "#F6F2EE",
    halos: [
      ["#7FA6E0", -140, -60, 400, 380, 1, "nuage"],
      ["#B4CBF2", 0, -100, 300, 260, 0.9, "organique"],
      ["#2F52FF", -120, 220, 260, 220, 0.6, "orbe"],
      ["#FFFFFF", 140, 90, 200, 200, 0.9, "orbe"],
      ["#F2A39C", 220, 80, 400, 360, 1, "nuage"],
      ["#FF6E5E", 300, 240, 240, 200, 0.75, "goutte"],
    ],
  },
  // Blue and red waves rolling in, foam between them
  maree: {
    bg: "#F5F2EE",
    halos: [
      ["#2F52FF", -200, -40, 560, 280, 1, "haricot"],
      ["#7FA6E0", -60, 90, 520, 150, 0.9, "haricot"],
      ["#FFFFFF", -40, 160, 520, 100, 0.95, "ovale"],
      ["#F2A39C", 20, 190, 520, 150, 0.9, "haricot"],
      ["#FF2020", 60, 230, 560, 280, 1, "haricot"],
    ],
  },
  // For buttons (fit="stretch"): blue orb spirit, light highlights at the
  // top, deep indigo at the bottom; dark enough for cream text everywhere.
  "bleu-bouton": {
    bg: "#2238F0",
    halos: [
      ["#2F52FF", -40, -60, 300, 360, 1, "organique"],
      ["#7FA6E0", -60, -160, 260, 260, 0.75, "nuage"],
      ["#B4CBF2", 160, -200, 220, 230, 0.45, "goutte"],
      ["#1D1A63", 220, 180, 300, 300, 0.95, "organique"],
      ["#1C30DA", -80, 220, 280, 260, 0.9, "orbe"],
      ["#5E86F0", 300, -80, 220, 220, 0.6, "nuage"],
    ],
  },
  "orbe-bleu": {
    bg: "#E8ECF3",
    halos: [
      ["#7FA6E0", -40, 0, 470, 430, 0.9, "nuage"],
      ["#2238F0", 40, 40, 330, 300, 1, "orbe"],
      ["#1D1A63", 150, 10, 240, 230, 1, "organique"],
      ["#9EC0E8", -60, 260, 320, 220, 0.7, "haricot"],
    ],
  },
  "orbe-rouge": {
    bg: "#F4EFEA",
    halos: [
      ["#F1A79F", 40, -40, 380, 480, 0.9, "goutte"],
      ["#D8261F", 90, 40, 280, 340, 1, "organique"],
      ["#A9161A", 150, 100, 170, 220, 0.9, "orbe"],
    ],
  },
};

// Monochrome fractal noise (SVG feTurbulence), tiled over the halos.
// Shared fine grain (variant A), see lib/paper.ts


const pct = (v: number, total: number) => `${(v / total) * 100}%`;

export default function GrainyBlur({
  variant = "diagonale",
  className = "",
  animate = true,
  fit = "cover",
  grain = 0.85,
}: {
  variant?: GrainyVariant;
  className?: string;
  /** Slow morph breathing (disabled with prefers-reduced-motion). */
  animate?: boolean;
  /**
   * "cover": 452×396 frame cropped without distortion (default).
   * "stretch": composition squeezed to the container (keeps every band
   * visible in a very wide format, e.g. a button). Blur in px.
   */
  fit?: "cover" | "stretch";
  /** Grain opacity (0–1). */
  grain?: number;
}) {
  const { bg, halos } = VARIANTS[variant];
  const stretch = fit === "stretch";
  return (
    <div
      aria-hidden="true"
      className={`relative overflow-hidden [container-type:size] ${className}`}
      style={{ backgroundColor: bg }}
    >
      {/* Halos: 452×396 frame scaled "cover" (never stretched → no purple
          blending in wide formats), slightly oversized so the blur does not
          wash out the edges. In "stretch", squeezed to the container. */}
      <div
        className="absolute top-1/2 left-1/2"
        style={
          stretch
            ? { width: "110%", height: "110%", transform: "translate(-50%, -50%)", filter: "blur(2px)" }
            : {
                width: `max(115cqw, calc(115cqh * ${FRAME_W} / ${FRAME_H}))`,
                aspectRatio: `${FRAME_W} / ${FRAME_H}`,
                transform: "translate(-50%, -50%)",
                filter: "blur(7cqmin)",
              }
        }
      >
        {halos.map(([color, x, y, w, h, opacity, shape], i) => (
          <Morph
            key={i}
            name={shape}
            color={color}
            opacity={opacity}
            animate={animate}
            duration={12 + i * 2.5}
            className="absolute"
            style={{
              left: pct(x, FRAME_W),
              top: pct(y, FRAME_H),
              width: pct(w, FRAME_W),
              height: pct(h, FRAME_H),
              filter: stretch ? "blur(3px)" : "blur(6cqmin)",
            }}
          />
        ))}
      </div>
      {/* Grain A: fine, light, overlaid */}
      <div
        className="pointer-events-none absolute inset-0 mix-blend-overlay"
        style={{ backgroundImage: GRAIN, opacity: grain }}
      />
    </div>
  );
}
