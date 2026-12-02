/**
 * POPolitics morph library: organic shapes for the grainy/blur halos
 * (design.md §5). Each morph is a closed, smooth SVG path in a 100×100
 * viewBox, built from a radius profile (one radius per angle), then
 * rounded with Catmull-Rom → cubic Bézier curves.
 *
 * For animation, every morph also has a "breathing" variant with the SAME
 * number of points (required to interpolate the `d` attribute).
 */

export type MorphName =
  | "ovale"
  | "orbe"
  | "goutte"
  | "haricot"
  | "petale"
  | "nuage"
  | "etoile"
  | "croissant"
  | "organique";

interface MorphDef {
  label: string;
  /** Radii (0–1.15) around the centre, evenly spaced in angle. */
  radii: number[];
  /** Horizontal / vertical stretch. */
  sx?: number;
  sy?: number;
  /** Rotation in degrees. */
  rotate?: number;
  /** Breathing amplitude (0–0.2). */
  breathe?: number;
  /** Custom base outline (otherwise a circle modulated by `radii`). */
  base?: () => [number, number][];
}

/** Smooth radius profile: sum of sinusoids sampled over n points. */
function wave(n: number, terms: [freq: number, amp: number, phase: number][]): number[] {
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return 1 + terms.reduce((acc, [f, a, ph]) => acc + a * Math.cos(f * t + ph), 0);
  });
}

/** Crescent: outer arc of a large circle, back along a shifted inner arc. */
function crescentBase(): [number, number][] {
  const pts: [number, number][] = [];
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = (-140 + (280 * i) / (n - 1)) * (Math.PI / 180);
    pts.push([50 + 44 * Math.cos(a), 50 + 44 * Math.sin(a)]);
  }
  for (let i = n - 1; i >= 0; i--) {
    const a = (-105 + (210 * i) / (n - 1)) * (Math.PI / 180);
    pts.push([82 + 26 * Math.cos(a), 50 + 30 * Math.sin(a)]);
  }
  return pts;
}

export const MORPHS: Record<MorphName, MorphDef> = {
  // Flattened disc (moodboard oval, top left)
  ovale: { label: "Ovale", radii: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], sx: 1.05, sy: 0.5, rotate: -6, breathe: 0.04 },
  // Almost-circle, very slightly irregular (blue / red orbs)
  orbe: { label: "Orbe", radii: wave(24, [[2, 0.03, 0.4], [3, 0.02, 1.1]]), breathe: 0.05 },
  // Teardrop: a pointed end, a full round belly
  goutte: { label: "Goutte", radii: [1.3, 0.92, 0.72, 0.66, 0.7, 0.76, 0.8, 0.76, 0.7, 0.66, 0.72, 0.92], rotate: 25, breathe: 0.06 },
  // Bean: one deep notch on one side
  haricot: { label: "Haricot", radii: [1, 1, 0.97, 0.85, 0.55, 0.42, 0.55, 0.85, 0.97, 1, 1, 1], sx: 1.1, sy: 0.72, breathe: 0.07 },
  // Almond / petal: two softened points
  petale: { label: "Pétale", radii: [1.2, 1, 0.8, 0.68, 0.8, 1, 1.2, 1, 0.8, 0.68, 0.8, 1], sx: 0.6, rotate: 35, breathe: 0.06 },
  // Cloud: 6 rounded lobes
  nuage: { label: "Nuage", radii: wave(30, [[6, 0.07, 0], [2, 0.05, 0.6]]), sy: 0.72, breathe: 0.04 },
  // Soft 4-pointed star (moodboard star)
  etoile: { label: "Étoile douce", radii: [1.15, 0.36, 1.15, 0.36, 1.15, 0.36, 1.15, 0.36], rotate: 12, breathe: 0.04 },
  // Crescent: full on one side, hollowed on the other
  croissant: { label: "Croissant", radii: Array(18).fill(1), base: crescentBase, rotate: -30, breathe: 0.04 },
  // Free, asymmetric shape
  organique: { label: "Organique", radii: wave(24, [[2, 0.12, 0.5], [3, 0.07, 1.3], [5, 0.03, 0.4]]), breathe: 0.07 },
};

export const MORPH_NAMES = Object.keys(MORPHS) as MorphName[];

const round = (n: number) => Math.round(n * 100) / 100;

/** Points of a radius profile, centred in a 100×100 viewBox. */
function points(def: MorphDef, radii: number[]): [number, number][] {
  const n = radii.length;
  const rot = ((def.rotate ?? 0) * Math.PI) / 180;
  const base = 44;
  const custom = def.base?.();
  return radii.map((r, i) => {
    let x: number, y: number;
    if (custom) {
      // custom outline: radius scaled from the centre
      x = (custom[i][0] - 50) * r;
      y = (custom[i][1] - 50) * r;
    } else {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      x = Math.cos(a) * r * base * (def.sx ?? 1);
      y = Math.sin(a) * r * base * (def.sy ?? 1);
    }
    return [50 + x * Math.cos(rot) - y * Math.sin(rot), 50 + x * Math.sin(rot) + y * Math.cos(rot)];
  });
}

/** Closed, smooth path (closed Catmull-Rom → cubic Bézier). */
function smoothPath(pts: [number, number][]): string {
  const n = pts.length;
  const p = (i: number) => pts[(i + n) % n];
  let d = `M${round(p(0)[0])} ${round(p(0)[1])}`;
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${round(c1[0])} ${round(c1[1])} ${round(c2[0])} ${round(c2[1])} ${round(p2[0])} ${round(p2[1])}`;
  }
  return `${d} Z`;
}

/** Path of a morph at rest. */
export function morphPath(name: MorphName): string {
  const def = MORPHS[name];
  return smoothPath(points(def, def.radii));
}

/**
 * "Breathing" variants (same number of points) for animation: a slow wave
 * (2 lobes) runs around the shape, phase-shifted at each keyframe. The
 * silhouette undulates gently without crenellating or changing nature.
 */
export function morphKeyframes(name: MorphName): string[] {
  const def = MORPHS[name];
  const amp = def.breathe ?? 0.06;
  const n = def.radii.length;
  const wave = (phase: number) =>
    def.radii.map((r, i) => r * (1 + amp * Math.sin((i / n) * Math.PI * 4 + phase)));
  const frames = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((ph) => smoothPath(points(def, wave(ph))));
  return [...frames, frames[0]];
}
