import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 text-center md:px-8 md:py-24">
      <p className="font-mono text-sm text-accent">404</p>
      <h1 className="mt-2 font-serif text-h1 text-brand md:text-h1-lg">Page introuvable</h1>
      <p className="mt-4 text-fg-muted">
        Cette page n&apos;existe pas ou a été déplacée.
      </p>
      <Link href="/" className="mt-8 inline-block bg-brand px-6 py-3 font-semibold text-fg-inverse hover:bg-ink-950">
        Retour à l&apos;accueil
      </Link>
    </section>
  );
}
