import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import GrainyBlur from "@/components/GrainyBlur";

/** White card with a grainy orb bleeding from the corner (link out). */
export default function CartePapier({
  href,
  label,
  titre,
  note,
  variant,
}: {
  href: string;
  label: string;
  titre: string;
  note: string;
  variant: "orbe-bleu" | "orbe-rouge";
}) {
  const externe = !href.startsWith("/");
  const Tag = externe ? "a" : Link;
  return (
    <Tag
      href={href}
      {...(externe ? { target: "_blank", rel: "noreferrer" } : {})}
      className="group relative flex min-h-[180px] flex-col justify-between overflow-hidden border border-border bg-surface p-6 transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(.2,.8,.2,1)] hover:-translate-y-1 hover:shadow-[0_24px_40px_-24px_rgba(17,44,92,.35)] motion-reduce:transition-none md:p-8"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-1/2 -right-1/4 aspect-square w-[70%] opacity-80 transition-transform duration-700 group-hover:scale-110"
        style={{
          maskImage: "radial-gradient(closest-side, #000 30%, transparent)",
          WebkitMaskImage: "radial-gradient(closest-side, #000 30%, transparent)",
        }}
      >
        <GrainyBlur variant={variant} className="h-full w-full" />
      </div>
      <p className="relative font-mono text-[11px] tracking-[0.08em] text-fg-muted uppercase">{label}</p>
      <div className="relative mt-6">
        <p className="flex items-start justify-between gap-4 font-serif text-[26px] leading-[30px] text-brand">
          <span className="bg-[linear-gradient(var(--color-deco),var(--color-deco))] bg-[length:0%_2px] bg-[position:0_100%] bg-no-repeat transition-[background-size] duration-500 group-hover:bg-[length:100%_2px]">
            {titre}
          </span>
          {!externe ? (
            <ArrowRight size={20} aria-hidden="true" className="mt-1 shrink-0 transition-transform group-hover:translate-x-1" />
          ) : (
            <ArrowUpRight size={20} aria-hidden="true" className="mt-1 shrink-0" />
          )}
        </p>
        <p className="mt-2 text-sm text-fg-muted">
          {note} {externe && <span className="sr-only">(nouvel onglet)</span>}
        </p>
      </div>
    </Tag>
  );
}
