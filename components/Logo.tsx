import Morph from "@/components/Morph";
import { morphPath } from "@/lib/morphs";
import { GRAIN } from "@/lib/paper";

// Star silhouette as a CSS mask: the grain only lands on the star.
const STAR_MASK = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><path d='${morphPath("etoile")}'/></svg>`,
)}")`;

/**
 * POPolitics logo (direction « A · Étoile », validated): serif wordmark
 * (Instrument Serif), the dot of the « i » replaced by the moodboard's
 * 4-pointed red star. Favicon: app/icon.svg (star on navy).
 */
const SIZES = { sm: 26, md: 34, lg: 64 } as const;

export default function Logo({
  size = "sm",
  inverse = false,
}: {
  size?: keyof typeof SIZES;
  /** on a dark background */
  inverse?: boolean;
}) {
  const fs = SIZES[size];
  return (
    <span
      role="img"
      aria-label="POPolitics"
      className={`inline-flex items-baseline font-serif leading-none ${inverse ? "text-fg-inverse" : "text-brand"}`}
      style={{ fontSize: fs }}
    >
      <span aria-hidden="true">POPol</span>
      <span aria-hidden="true" className="relative">
        {/* dotless i (U+0131), the star replaces the dot */}
        ı
        {/* Grainy star (same treatment as the hero star): fine grain in
            overlay, clipped to the star's silhouette */}
        <span
          className="absolute left-1/2 -translate-x-1/2 isolate"
          style={{ width: fs * 0.42, height: fs * 0.42, top: -fs * 0.12 }}
        >
          <Morph name="etoile" color="var(--color-deco)" animate={false} className="absolute inset-0 h-full w-full" />
          <span
            className="absolute inset-0 mix-blend-overlay"
            style={{
              // doubled grain: still readable at 14 px (navbar)
              backgroundImage: `${GRAIN}, ${GRAIN}`,
              backgroundPosition: "0 0, 37px 53px",
              maskImage: STAR_MASK,
              WebkitMaskImage: STAR_MASK,
              maskSize: "100% 100%",
              WebkitMaskSize: "100% 100%",
            }}
          />
        </span>
      </span>
      <span aria-hidden="true">tics</span>
    </span>
  );
}
