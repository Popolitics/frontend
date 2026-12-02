import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import Morph from "@/components/Morph";
import { morphPath, type MorphName } from "@/lib/morphs";
import { GRAIN } from "@/lib/paper";

/**
 * "Explorer par thème" (design.md): one tile per theme instead of pills.
 * Each theme has its own organic shape from the morph library, blurred and
 * grainy like the orbs, bleeding from the top-right corner. Blue and red
 * tones alternate in a checkerboard (the orbs' palette, never purple).
 * Hover: the shape grows and turns, the arrow slides in, the name gets the
 * red underline (same gesture as the scrutin cards).
 */

const SHAPES: MorphName[] = [
  "orbe",
  "goutte",
  "haricot",
  "petale",
  "nuage",
  "organique",
  "croissant",
  "ovale",
  "etoile",
  "goutte",
];

// [shape colour, halo colour] taken from the orbe-bleu / orbe-rouge orbs
const BLEUS: [string, string][] = [
  ["#2238F0", "#7FA6E0"],
  ["#1D1A63", "#9EC0E8"],
];
const ROUGES: [string, string][] = [
  ["#D8261F", "#F1A79F"],
  ["#A9161A", "#F1A79F"],
];

/** Grain mask = the (blurred) shape: the grain only shows on the colour,
 *  never as a grey square on the white tile. */
const grainMask = (name: MorphName) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='-20 -20 140 140'><filter id='b'><feGaussianBlur stdDeviation='7'/></filter><path filter='url(%23b)' d='${morphPath(name)}'/></svg>`,
  ).replace(/%2523/g, "%23")}")`;

export default function ThemesGrid({ themes, href }: { themes: string[]; href: (theme: string) => string }) {
  return (
    <ul className="grid grid-cols-2 gap-px border border-border bg-border">
      {themes.map((t, i) => {
        // checkerboard on the 2 columns: blue / red alternate on each row
        const bleu = (i + Math.floor(i / 2)) % 2 === 0;
        const [c, halo] = (bleu ? BLEUS : ROUGES)[Math.floor(i / 2) % 2];
        return (
          <li key={t} className="bg-surface">
            <Link
              href={href(t)}
              className="group relative flex h-[88px] flex-col justify-between overflow-hidden p-4 outline-offset-[-2px]"
            >
              {/* Shape: halo + shape, blurred, cropped by the tile */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-7 -right-7 size-[92px] transition-transform duration-700 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:translate-x-[-10px] group-hover:translate-y-[6px] group-hover:scale-[1.45] group-hover:rotate-[24deg] motion-reduce:transition-none"
              >
                <Morph
                  name={SHAPES[i % SHAPES.length]}
                  color={halo}
                  duration={16 + i}
                  className="absolute -inset-3"
                  style={{ filter: "blur(9px)" }}
                />
                <Morph
                  name={SHAPES[i % SHAPES.length]}
                  color={c}
                  opacity={0.9}
                  duration={13 + i}
                  className="absolute inset-3"
                  style={{ filter: "blur(5px)" }}
                />
                <span
                  className="absolute -inset-3 mix-blend-overlay"
                  style={{
                    backgroundImage: GRAIN,
                    maskImage: grainMask(SHAPES[i % SHAPES.length]),
                    WebkitMaskImage: grainMask(SHAPES[i % SHAPES.length]),
                    maskSize: "100% 100%",
                    WebkitMaskSize: "100% 100%",
                  }}
                />
              </span>

              <span className="relative font-mono text-[11px] text-fg-muted">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="relative flex items-end justify-between gap-2">
                <span className="bg-[linear-gradient(var(--color-deco),var(--color-deco))] bg-[length:0%_2px] bg-[position:0_100%] bg-no-repeat font-serif text-[22px] leading-[26px] text-brand transition-[background-size] duration-500 ease-out group-hover:bg-[length:100%_2px] motion-reduce:transition-none">
                  {t}
                </span>
                <ArrowRight
                  size={16}
                  aria-hidden="true"
                  className="mb-1 shrink-0 -translate-x-2 text-brand opacity-0 transition-[opacity,transform] duration-300 group-hover:translate-x-0 group-hover:opacity-100"
                />
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
