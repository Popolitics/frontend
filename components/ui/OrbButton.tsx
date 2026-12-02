import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import type { ReactNode } from "react";
import GrainyBlur from "@/components/GrainyBlur";
import { GRAIN } from "@/lib/paper";

/**
 * Main "grainy" button: "bleu-bouton" composition (blue orb spirit, light
 * highlights at the top, indigo at the bottom) squeezed to the button,
 * pronounced grain, cream text. Zoom on hover; the arrow slides.
 */
const base =
  "group relative inline-flex shrink-0 items-center justify-center overflow-hidden font-semibold text-fg-inverse";

const SIZES = {
  md: "px-7 py-3",
  sm: "px-4 py-2 text-sm",
} as const;
type Size = keyof typeof SIZES;

function Inner({ children }: { children: ReactNode }) {
  return (
    <>
      <span aria-hidden="true" className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-110">
        <GrainyBlur variant="bleu-bouton" fit="stretch" grain={0} className="h-full w-full" />
      </span>
      {/* Pronounced grain: overlay + a little multiply for depth */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 mix-blend-overlay" style={{ backgroundImage: GRAIN, opacity: 1 }} />
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 mix-blend-soft-light" style={{ backgroundImage: GRAIN, opacity: 0.8 }} />
      <span
        className="relative inline-flex items-center gap-3"
        style={{ textShadow: "0 1px 6px rgba(17,44,92,.35)" }}
      >
        {children}
        <ArrowRight size={20} weight="regular" aria-hidden="true" className="transition-transform group-hover:translate-x-1" />
      </span>
    </>
  );
}

export function OrbButton({
  children,
  className = "",
  type = "button",
  size = "md",
}: {
  children: ReactNode;
  className?: string;
  type?: "button" | "submit";
  size?: Size;
}) {
  return (
    <button type={type} className={`${base} ${SIZES[size]} ${className}`}>
      <Inner>{children}</Inner>
    </button>
  );
}

export function OrbLink({
  href,
  children,
  className = "",
  size = "md",
}: {
  href: string;
  children: ReactNode;
  className?: string;
  size?: Size;
}) {
  return (
    <Link href={href} className={`${base} ${SIZES[size]} ${className}`}>
      <Inner>{children}</Inner>
    </Link>
  );
}
