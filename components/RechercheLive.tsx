"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { MagnifyingGlass } from "@phosphor-icons/react";

/**
 * Search field of the server-rendered lists (/scrutins, /textes): filters
 * as you type. Each keystroke (debounced) rewrites `?q=` in the URL and
 * resets the page; the server re-renders the list, so the URL stays
 * shareable. Without JS the form still submits normally.
 */
export default function RechercheLive({ label, placeholder }: { label: string; placeholder: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [valeur, setValeur] = useState(params.get("q") ?? "");
  const [enCours, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // keep the field in sync when the URL changes elsewhere (back button…)
  const qUrl = params.get("q") ?? "";
  const derniere = useRef(qUrl);
  useEffect(() => {
    if (qUrl !== derniere.current) {
      derniere.current = qUrl;
      setValeur(qUrl);
    }
  }, [qUrl]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  function appliquer(q: string) {
    const next = new URLSearchParams(params.toString());
    const propre = q.trim();
    if (propre) next.set("q", propre);
    else next.delete("q");
    next.delete("page");
    derniere.current = propre;
    const qs = next.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  }

  return (
    <form
      action={pathname}
      role="search"
      className="flex items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (timer.current) clearTimeout(timer.current);
        appliquer(valeur);
      }}
    >
      {[...params.entries()]
        .filter(([k]) => k !== "q" && k !== "page")
        .map(([k, v]) => (
          <input key={k} type="hidden" name={k} value={v} />
        ))}
      <label className="flex flex-1 items-center gap-3 border-b-2 border-ink-950 pb-2 focus-within:border-deco">
        <MagnifyingGlass
          size={20}
          aria-hidden="true"
          className={`shrink-0 text-fg-muted transition-opacity ${enCours ? "animate-pulse" : ""}`}
        />
        <span className="sr-only">{label}</span>
        <input
          name="q"
          type="search"
          value={valeur}
          onChange={(e) => {
            const v = e.target.value;
            setValeur(v);
            if (timer.current) clearTimeout(timer.current);
            timer.current = setTimeout(() => appliquer(v), 250);
          }}
          placeholder={placeholder}
          autoComplete="off"
          className="w-full bg-transparent text-xl text-fg outline-none placeholder:text-fg-muted/70 [&::-webkit-search-cancel-button]:hidden"
        />
      </label>
      <button type="submit" className="border border-ink-950 px-4 py-2 text-sm font-medium text-fg hover:bg-ink-950 hover:text-bg">
        Rechercher
      </button>
    </form>
  );
}
