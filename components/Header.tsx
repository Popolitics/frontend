import Link from "next/link";
import { List, MagnifyingGlass, X } from "@phosphor-icons/react/dist/ssr";
import Logo from "@/components/Logo";
import NavLinks from "@/components/NavLinks";
import SearchToggle from "@/components/SearchToggle";
import { OrbLink } from "@/components/ui/OrbButton";

function SearchForm({ className = "" }: { className?: string }) {
  return (
    <form action="/recherche" role="search" className={`relative ${className}`}>
      <label htmlFor="site-search" className="sr-only">
        Rechercher un député, un texte ou un code postal
      </label>
      <MagnifyingGlass
        size={18}
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-0 -translate-y-1/2 text-fg-muted"
      />
      <input
        id="site-search"
        name="q"
        type="search"
        placeholder="Un député, un texte, un code postal"
        className="w-full border-0 border-b-2 border-ink-950 bg-transparent py-2 pr-2 pl-7 text-base text-fg outline-none placeholder:text-fg-muted/70 focus-visible:border-deco focus-visible:outline-none"
      />
    </form>
  );
}

export default function Header() {
  return (
    // Sticky + translucent blurred background: the page stays visible
    // underneath when scrolling (design.md §6).
    <header className="sticky top-0 z-40 border-b border-border/70 bg-bg/80 backdrop-blur-md">
      {/* 3-column grid (logo | centred links | actions): the links do not
          move when the search opens. */}
      <nav className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-6 px-4 py-3 md:min-h-20 md:px-8 lg:grid lg:grid-cols-[1fr_auto_1fr]">
        <Link href="/" aria-label="POPolitics, accueil" className="flex shrink-0 items-center justify-self-start pt-1">
          <Logo size="md" />
        </Link>

        {/* Desktop */}
        <NavLinks className="hidden items-center gap-6 lg:flex" />
        <div className="hidden items-center justify-end gap-4 lg:flex">
          <SearchToggle />
          <OrbLink href="/mon-espace" size="sm">
            Mon espace
          </OrbLink>
        </div>

        {/* Mobile: menu without JS */}
        <details className="group lg:hidden">
          <summary className="flex cursor-pointer list-none items-center gap-2 p-2 text-fg [&::-webkit-details-marker]:hidden">
            <List size={24} aria-hidden="true" className="group-open:hidden" />
            <X size={24} aria-hidden="true" className="hidden group-open:block" />
            <span className="sr-only">Menu</span>
          </summary>
          <div className="absolute inset-x-0 top-full z-20 border-b border-border bg-bg px-4 pt-2 pb-6">
            <SearchForm className="mt-2" />
            <NavLinks className="mt-6 flex flex-col items-start gap-4 text-lg" />
            <OrbLink href="/mon-espace" className="mt-6 w-full">
              Mon espace
            </OrbLink>
          </div>
        </details>
      </nav>
    </header>
  );
}
