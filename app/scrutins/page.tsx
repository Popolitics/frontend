import type { Metadata } from "next";
import Link from "next/link";
import RechercheLive from "@/components/RechercheLive";
import LigneScrutin from "@/components/LigneScrutin";
import { SCRUTINS_INDEX, SCRUTINS_META } from "@/lib/scrutins";

export const metadata: Metadata = { title: "Scrutins · POPolitics" };

/**
 * Ballot list (no wireframe page: designed in the site's DA). Server
 * rendered, filters in the URL (no data shipped to the browser):
 * type, result, accent-insensitive search, pages of 30. Ballots grouped by
 * sitting day under a big serif date, as in the home agenda.
 */

type Item = (typeof SCRUTINS_INDEX)[number];
const PAR_PAGE = 30;
const fmt = (n: number) => n.toLocaleString("fr-FR");
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const JOURS = ["Dim.", "Lun.", "Mar.", "Mer.", "Jeu.", "Ven.", "Sam."];
const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

const TYPES: { id: string; label: string; test: (s: Item) => boolean }[] = [
  { id: "", label: "Tous", test: () => true },
  { id: "solennels", label: "Votes solennels", test: (s) => s.type === "SPS" },
  { id: "ensemble", label: "Sur l'ensemble d'un texte", test: (s) => s.titreCourt.startsWith("Vote sur l'ensemble") },
  { id: "censure", label: "Motions de censure", test: (s) => s.type === "MOC" },
  { id: "amendements", label: "Amendements", test: (s) => /^(Sous-)?[Aa]mendement/.test(s.titreCourt) },
];
const RESULTATS = [
  { id: "", label: "Tous" },
  { id: "adopte", label: "Adoptés" },
  { id: "rejete", label: "Rejetés" },
];

type Params = { type?: string; resultat?: string; q?: string; page?: string };

function url(p: Params, patch: Partial<Params>) {
  const next = { ...p, ...patch };
  const qs = new URLSearchParams(Object.entries(next).filter(([, v]) => v) as [string, string][]);
  const str = qs.toString();
  return str ? `/scrutins?${str}` : "/scrutins";
}

export default async function ListeScrutins({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
  const type = TYPES.find((t) => t.id === (p.type ?? "")) ?? TYPES[0];
  const q = norm((p.q ?? "").trim());
  const liste = SCRUTINS_INDEX.filter(
    (s) =>
      type.test(s) &&
      (!p.resultat || (p.resultat === "adopte") === (s.sort === "adopté")) &&
      (!q || norm(s.titreCourt).includes(q) || String(s.numero) === q),
  );
  const pages = Math.max(1, Math.ceil(liste.length / PAR_PAGE));
  const page = Math.min(Math.max(1, Number(p.page) || 1), pages);
  const vue = liste.slice((page - 1) * PAR_PAGE, page * PAR_PAGE);

  // group by sitting day
  const jours: [string, Item[]][] = [];
  for (const s of vue) {
    const last = jours[jours.length - 1];
    if (last && last[0] === s.date) last[1].push(s);
    else jours.push([s.date, [s]]);
  }
  const plusAncien = SCRUTINS_INDEX[SCRUTINS_INDEX.length - 1]?.date;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 md:px-8">
      {/* HEADER */}
      <header className="pt-12 md:pt-16">
        <p className="font-mono text-[11px] tracking-[0.08em] text-fg-muted uppercase">
          Assemblée nationale · 17e législature
        </p>
        <h1 className="mt-3 font-serif text-[56px] leading-none text-brand md:text-[88px]">Scrutins</h1>
        <p className="mt-5 max-w-2xl text-lg text-fg-muted">
          Chaque vote public de l&apos;Assemblée, avec le résultat, le vote de chaque groupe et celui de chaque député.
        </p>
      </header>

      {/* FILTERS */}
      <div className="mt-10 border-y border-ink-950 py-5">
        <RechercheLive label="Rechercher un scrutin" placeholder="Un texte, un amendement, un numéro de scrutin…" />
        <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <Filtres label="Type" items={TYPES} actif={type.id} href={(id) => url(p, { type: id, page: "" })} />
          <Filtres label="Résultat" items={RESULTATS} actif={p.resultat ?? ""} href={(id) => url(p, { resultat: id, page: "" })} />
        </div>
      </div>

      <p className="mt-6 font-mono text-xs text-fg-muted" aria-live="polite">
        {liste.length ? `${fmt(liste.length)} scrutin${liste.length > 1 ? "s" : ""}` : "Aucun scrutin ne correspond"}
        {liste.length > PAR_PAGE && ` · page ${page} sur ${pages}`}
      </p>

      {/* LIST, by sitting day */}
      <div className="mt-4">
        {jours.map(([date, items]) => {
          const d = new Date(`${date}T12:00:00`);
          return (
            <section key={date} aria-label={`Séance du ${date}`} className="grid gap-x-8 border-t border-border py-6 md:grid-cols-[7rem_1fr]">
              <p className="mb-3 flex items-baseline gap-3 md:sticky md:top-24 md:mb-0 md:block md:self-start">
                <span className="block font-serif text-[48px] leading-none text-brand">{date.slice(8, 10)}</span>
                <span className="mt-1.5 block font-mono text-[11px] tracking-[0.06em] text-fg-muted uppercase">
                  {JOURS[d.getDay()]} {MOIS[d.getMonth()]} {d.getFullYear()}
                </span>
              </p>
              <ol>
                {items.map((s) => (
                  <LigneScrutin key={s.numero} s={s} />
                ))}
              </ol>
            </section>
          );
        })}
      </div>

      {/* PAGINATION */}
      {pages > 1 && (
        <nav aria-label="Pagination" className="mt-6 flex items-center justify-between border-t border-ink-950 pt-5 font-mono text-xs">
          {page > 1 ? (
            <Link href={url(p, { page: String(page - 1) })} className="border border-border px-3 py-1.5 text-fg hover:border-ink-950">
              ← Plus récents
            </Link>
          ) : (
            <span />
          )}
          <span className="text-fg-muted">
            {page} / {pages}
          </span>
          {page < pages ? (
            <Link href={url(p, { page: String(page + 1) })} className="border border-border px-3 py-1.5 text-fg hover:border-ink-950">
              Plus anciens →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}

      <p className="mt-16 border-t border-border pt-4 font-mono text-[11px] text-fg-muted">
        Les 400 derniers scrutins, et tous les votes solennels, motions de censure et votes sur l&apos;ensemble d&apos;un
        texte depuis le {plusAncien && `${plusAncien.slice(8, 10)}/${plusAncien.slice(5, 7)}/${plusAncien.slice(0, 4)}`}.
        Données : Assemblée nationale (Open Data) · à jour au{" "}
        {`${SCRUTINS_META.generatedAt.slice(8, 10)}/${SCRUTINS_META.generatedAt.slice(5, 7)}/${SCRUTINS_META.generatedAt.slice(0, 4)}`}
      </p>
    </div>
  );
}

/** Filter chips: mono labels, the active one underlined in red. */
function Filtres({
  label,
  items,
  actif,
  href,
}: {
  label: string;
  items: { id: string; label: string }[];
  actif: string;
  href: (id: string) => string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <span className="font-mono text-[11px] tracking-[0.08em] text-fg-muted uppercase">{label}</span>
      {items.map((it) => {
        const on = it.id === actif;
        return (
          <Link
            key={it.id}
            href={href(it.id)}
            aria-current={on ? "true" : undefined}
            className={`text-sm transition-colors ${
              on
                ? "font-semibold text-brand underline decoration-deco decoration-2 underline-offset-[6px]"
                : "text-fg-muted hover:text-brand"
            }`}
          >
            {it.label}
          </Link>
        );
      })}
    </div>
  );
}
