import Link from "next/link";

const LEGAL_LINKS = [
  { href: "/methode", label: "Méthode et sources" },
  { href: "/mentions-legales", label: "Mentions légales" },
  { href: "/confidentialite", label: "Confidentialité" },
];

export default function Footer() {
  return (
    <footer className="border-t border-border text-sm text-fg-muted">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 md:flex-row md:items-center md:justify-between md:px-8 pb-24 md:pb-28">
        <p>
          Données : Assemblée nationale (Open Data)
          <span className="mx-2" aria-hidden="true">·</span>
          <span>© {new Date().getFullYear()} POPolitics</span>
        </p>
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          {LEGAL_LINKS.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="underline underline-offset-4 hover:text-fg">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
