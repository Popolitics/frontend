"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export const NAV_LINKS = [
  { href: "/", label: "Accueil" },
  { href: "/scrutins", label: "Scrutins" },
  { href: "/deputes", label: "Députés" },
  { href: "/textes", label: "Textes" },
  { href: "/methode", label: "Méthode" },
];

/**
 * Main links. Red underline (deco) that unrolls from left to right on
 * hover, and stays drawn on the active page (design.md §6).
 */
export default function NavLinks({ className = "" }: { className?: string }) {
  const pathname = usePathname() ?? "";
  return (
    <ul className={className}>
      {NAV_LINKS.map((link) => {
        // home: exact match only (every path starts with "/")
        const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
        return (
          <li key={link.href}>
            <Link
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={`group/link relative inline-block py-1 transition-colors hover:text-brand ${active ? "text-brand" : "text-fg"}`}
            >
              {link.label}
              <span
                aria-hidden="true"
                className={`absolute inset-x-0 -bottom-0.5 h-0.5 origin-left bg-deco transition-transform duration-300 ease-out group-hover/link:scale-x-100 ${active ? "scale-x-100" : "scale-x-0"}`}
              />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
