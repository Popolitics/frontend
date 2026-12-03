import Link from "next/link";
import {
  POSITION_LABEL,
  RESULTAT_LABEL,
  type ResultatScrutin,
  type VotePosition,
} from "@/lib/votes";

const pill = "inline-flex items-center rounded-full px-3 py-1 text-xs font-medium";

const POSITION_STYLE: Record<VotePosition, string> = {
  pour: "bg-vote-pour-subtle text-vote-pour-text",
  contre: "bg-vote-contre-subtle text-vote-contre-text",
  abstention: "bg-vote-abstention-subtle text-vote-abstention-text",
  "non-votant": "bg-bg-subtle text-fg-muted",
};

/** A deputy's position: label + colour, never the colour alone. */
export function PositionBadge({ position }: { position: VotePosition }) {
  return (
    <span className={`${pill} ${POSITION_STYLE[position]}`}>
      {POSITION_LABEL[position]}
    </span>
  );
}

/** Ballot result: neutral, the label carries the meaning. */
export function ResultatBadge({ resultat }: { resultat: ResultatScrutin }) {
  return (
    <span
      className={`${pill} border border-border-strong bg-bg text-fg font-semibold`}
    >
      {RESULTAT_LABEL[resultat]}
    </span>
  );
}

/** Clickable theme ("Explorer par thème"). */
export function ThemeChip({ label, href }: { label: string; href: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center rounded-full border border-border-strong px-4 py-2 text-sm text-fg transition-colors hover:bg-bg-subtle"
    >
      {label}
    </Link>
  );
}

/** Uppercase label above titles (UI/Label). */
export function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-label uppercase tracking-[0.08em] text-fg-muted font-medium">
      {children}
    </p>
  );
}
