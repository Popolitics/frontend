"use client";

import { useEffect, useRef, useState } from "react";
import { MagnifyingGlass, X } from "@phosphor-icons/react";

/**
 * Compact navbar search: a magnifying glass that opens into a field on
 * click. Closes with Escape, or on leaving it while empty. Editorial
 * field (red underline on focus), consistent with the hero.
 */
export default function SearchToggle() {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  return (
    <form
      action="/recherche"
      role="search"
      className="flex items-center"
    >
      <label htmlFor="nav-search" className="sr-only">
        Rechercher un député, un texte ou un code postal
      </label>
      <input
        ref={inputRef}
        id="nav-search"
        name="q"
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setValue("");
            setOpen(false);
          }
        }}
        onBlur={() => {
          if (!value) setOpen(false);
        }}
        tabIndex={open ? 0 : -1}
        aria-hidden={!open}
        placeholder="Un député, un texte, un code postal"
        className={`border-0 border-b-2 border-ink-950 bg-transparent [&::-webkit-search-cancel-button]:appearance-none py-1 text-sm text-fg outline-none transition-[width,opacity] duration-300 ease-out placeholder:text-fg-muted/70 focus-visible:border-deco focus-visible:outline-none ${
          open ? "w-44 px-1 opacity-100 xl:w-56" : "pointer-events-none w-0 px-0 opacity-0"
        }`}
      />
      <button
        type={open && value ? "submit" : "button"}
        onClick={() => {
          if (!open) setOpen(true);
        }}
        aria-label={open && value ? "Lancer la recherche" : "Ouvrir la recherche"}
        aria-expanded={open}
        aria-controls="nav-search"
        className="p-2 text-fg transition-colors hover:text-brand"
      >
        <MagnifyingGlass size={20} aria-hidden="true" />
      </button>
      {open && value && (
        <button
          type="button"
          onClick={() => {
            setValue("");
            inputRef.current?.focus();
          }}
          aria-label="Effacer la recherche"
          className="p-1 text-fg-muted hover:text-fg"
        >
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </form>
  );
}
