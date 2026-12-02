import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { MagnifyingGlass } from "@phosphor-icons/react/dist/ssr";
import { ELUS, ELUS_META, trouverElus, type Elu } from "@/lib/elus";
import { GRAIN } from "@/lib/paper";
import Partage from "@/components/Partage";

export const metadata: Metadata = { title: "Députés · POPolitics" };

/**
 * MP list (no wireframe page: designed in the site's DA). Server rendered,
 * filters in the URL: search (name, postal code, department… same engine
 * as the home search), group, sort; pages of 48. On top, the composition
 * of the Assembly as one grainy bar in the groups' colours; its legend
 * doubles as the group filter.
 */

const PAR_PAGE = 48;
const fmt = (n: number) => n.toLocaleString("fr-FR");
const TRIS = [
  { id: "", label: "Nom" },
  { id: "departement", label: "Département" },
  { id: "participation", label: "Participation" },
] as const;

type Params = { q?: string; groupe?: string; tri?: string; page?: string };

function url(p: Params, patch: Partial<Params>) {
  const next = { ...p, ...patch };
  const qs = new URLSearchParams(Object.entries(next).filter(([, v]) => v) as [string, string][]);
  const str = qs.toString();
  return str ? `/deputes?${str}` : "/deputes";
}

// groups, largest first, with their colour and full name
const GROUPES = (() => {
  const m = new Map<string, { abrege: string; nom: string; couleur: string | null; n: number }>();
  for (const e of ELUS) {
    const g = m.get(e.groupeAbrege);
    if (g) g.n++;
    else m.set(e.groupeAbrege, { abrege: e.groupeAbrege, nom: e.groupe, couleur: e.groupeCouleur, n: 1 });
  }
  return [...m.values()].sort((a, b) => b.n - a.n);
})();

const TRI: Record<string, (a: Elu, b: Elu) => number> = {
  "": (a, b) => a.nomTri.localeCompare(b.nomTri, "fr") || a.nom.localeCompare(b.nom, "fr"),
  departement: (a, b) => a.numDepartement.padStart(3, "0").localeCompare(b.numDepartement.padStart(3, "0")) || a.numCirco - b.numCirco,
  participation: (a, b) => (b.participation ?? -1) - (a.participation ?? -1),
};

export default async function ListeDeputes({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
  const q = (p.q ?? "").trim();
  const tri = TRI[p.tri ?? ""] ? (p.tri ?? "") : "";
  const base = q ? trouverElus(q) : ELUS;
  const liste = base.filter((e) => !p.groupe || e.groupeAbrege === p.groupe).sort(TRI[tri]);
  const pages = Math.max(1, Math.ceil(liste.length / PAR_PAGE));
  const page = Math.min(Math.max(1, Number(p.page) || 1), pages);
  const vue = liste.slice((page - 1) * PAR_PAGE, page * PAR_PAGE);
  const groupeActif = GROUPES.find((g) => g.abrege === p.groupe);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 md:px-8">
      {/* HEADER */}
      <header className="pt-12 md:pt-16">
        <p className="font-mono text-[11px] tracking-[0.08em] text-fg-muted uppercase">
          Assemblée nationale · 17e législature
        </p>
        <h1 className="mt-3 font-serif text-[56px] leading-none text-brand md:text-[88px]">Députés</h1>
        <p className="mt-5 max-w-2xl text-lg text-fg-muted">
          Les {fmt(ELUS.length)} députés en fonction : leurs votes, leur groupe et leur activité, à partir des données
          officielles.
        </p>
      </header>

      {/* COMPOSITION: one grainy bar, legend = group filter */}
      <section aria-labelledby="composition" className="mt-12">
        <h2 id="composition" className="font-mono text-[11px] tracking-[0.08em] text-fg-muted uppercase">
          Composition de l&apos;Assemblée par groupe
        </h2>
        <div aria-hidden="true" className="relative mt-3 flex h-6 w-full gap-[2px] overflow-hidden">
          {GROUPES.map((g) => (
            <Link
              key={g.abrege}
              href={url(p, { groupe: g.abrege === p.groupe ? "" : g.abrege, page: "" })}
              tabIndex={-1}
              title={`${g.nom} · ${g.n} députés`}
              className={`transition-opacity ${p.groupe && p.groupe !== g.abrege ? "opacity-25 hover:opacity-60" : "hover:opacity-80"}`}
              style={{ width: `${(100 * g.n) / ELUS.length}%`, backgroundColor: g.couleur ?? "var(--color-sand-400)" }}
            />
          ))}
          <span className="pointer-events-none absolute inset-0 mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
        </div>
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2" aria-label="Filtrer par groupe">
          {GROUPES.map((g) => {
            const on = g.abrege === p.groupe;
            return (
              <li key={g.abrege}>
                <Link
                  href={url(p, { groupe: on ? "" : g.abrege, page: "" })}
                  aria-current={on ? "true" : undefined}
                  title={g.nom}
                  className={`inline-flex items-center gap-2 text-sm transition-colors ${
                    on ? "font-semibold text-brand underline decoration-deco decoration-2 underline-offset-[6px]" : "text-fg-muted hover:text-brand"
                  }`}
                >
                  <span aria-hidden="true" className="size-2.5" style={{ backgroundColor: g.couleur ?? "var(--color-sand-400)" }} />
                  {g.abrege}
                  <span className="font-mono text-[11px] text-fg-muted">{g.n}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* SEARCH + SORT */}
      <div className="mt-10 border-y border-ink-950 py-5">
        <form action="/deputes" className="flex items-end gap-3">
          {p.groupe && <input type="hidden" name="groupe" value={p.groupe} />}
          {p.tri && <input type="hidden" name="tri" value={p.tri} />}
          <label className="flex flex-1 items-center gap-3 border-b-2 border-ink-950 pb-2 focus-within:border-deco">
            <MagnifyingGlass size={20} aria-hidden="true" className="shrink-0 text-fg-muted" />
            <span className="sr-only">Rechercher un député</span>
            <input
              name="q"
              defaultValue={q}
              placeholder="Un nom, un code postal, un département…"
              className="w-full bg-transparent text-xl text-fg outline-none placeholder:text-fg-muted/70"
            />
          </label>
          <button type="submit" className="border border-ink-950 px-4 py-2 text-sm font-medium text-fg hover:bg-ink-950 hover:text-bg">
            Rechercher
          </button>
        </form>
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="font-mono text-[11px] tracking-[0.08em] text-fg-muted uppercase">Trier par</span>
          {TRIS.map((t) => {
            const on = t.id === tri;
            return (
              <Link
                key={t.id}
                href={url(p, { tri: t.id, page: "" })}
                aria-current={on ? "true" : undefined}
                className={`text-sm transition-colors ${
                  on ? "font-semibold text-brand underline decoration-deco decoration-2 underline-offset-[6px]" : "text-fg-muted hover:text-brand"
                }`}
              >
                {t.label}
              </Link>
            );
          })}
        </div>
      </div>

      <p className="mt-6 font-mono text-xs text-fg-muted" aria-live="polite">
        {liste.length ? `${fmt(liste.length)} député${liste.length > 1 ? "s" : ""}` : "Aucun député ne correspond"}
        {groupeActif && ` · ${groupeActif.nom}`}
        {q && ` · « ${q} »`}
        {liste.length > PAR_PAGE && ` · page ${page} sur ${pages}`}
      </p>

      {/* GRID */}
      <ul className="mt-4 grid grid-cols-1 gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {vue.map((e) => (
          <li key={e.id} className="min-w-0 bg-surface">
            <CarteDepute e={e} />
          </li>
        ))}
      </ul>

      {/* PAGINATION */}
      {pages > 1 && (
        <nav aria-label="Pagination" className="mt-6 flex items-center justify-between font-mono text-xs">
          {page > 1 ? (
            <Link href={url(p, { page: String(page - 1) })} className="border border-border px-3 py-1.5 text-fg hover:border-ink-950">
              ← Précédents
            </Link>
          ) : (
            <span />
          )}
          <span className="text-fg-muted">
            {page} / {pages}
          </span>
          {page < pages ? (
            <Link href={url(p, { page: String(page + 1) })} className="border border-border px-3 py-1.5 text-fg hover:border-ink-950">
              Suivants →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}

      <p className="mt-16 border-t border-border pt-4 font-mono text-[11px] text-fg-muted">
        Participation : part des scrutins publics votés (pour, contre ou abstention) depuis le début du mandat. Données :
        Assemblée nationale (Open Data) · à jour au{" "}
        {`${ELUS_META.generatedAt.slice(8, 10)}/${ELUS_META.generatedAt.slice(5, 7)}/${ELUS_META.generatedAt.slice(0, 4)}`}
      </p>
    </div>
  );
}

/**
 * MP tile: official portrait with paper margin, group, serif name, seat,
 * participation. Card, portrait, group and name are shared elements with
 * the MP page header (<Partage>): they morph into it on click.
 */
function CarteDepute({ e }: { e: Elu }) {
  return (
    <Partage name={`elu-carte-${e.id}`}>
    <Link href={`/deputes/${e.id}`} className="group flex h-full gap-4 bg-surface p-4 transition-colors hover:bg-[#F4EFE8]/60">
      <Partage name={`elu-photo-${e.id}`}>
        <span className="h-[92px] w-[74px] shrink-0 border-[4px] border-[#F4EFE8] bg-[#F4EFE8]">
          <Image src={e.photo} alt="" width={74} height={92} unoptimized loading="lazy" className="h-full w-full object-cover" />
        </span>
      </Partage>
      <span className="flex min-w-0 flex-1 flex-col">
        <Partage name={`elu-groupe-${e.id}`}>
          <span className="flex items-center gap-1.5 font-mono text-[11px] tracking-[0.06em] text-fg-muted uppercase">
            <span aria-hidden="true" className="size-2 shrink-0" style={{ backgroundColor: e.groupeCouleur ?? "var(--color-sand-400)" }} />
            {e.groupeAbrege}
          </span>
        </Partage>
        <Partage name={`elu-nom-${e.id}`}>
        <span className="mt-1 self-start font-serif text-[21px] leading-[24px] text-brand">
          <span className="bg-[linear-gradient(var(--color-deco),var(--color-deco))] bg-[length:0%_2px] bg-[position:0_100%] bg-no-repeat transition-[background-size] duration-500 group-hover:bg-[length:100%_2px] motion-reduce:transition-none">
            {e.nom}
          </span>
        </span>
        </Partage>
        <span className="mt-1 truncate text-xs text-fg-muted">{e.circonscription}</span>
        <span
          className="mt-auto block pt-2"
          title="Part des scrutins publics votés (pour, contre ou abstention) depuis le début du mandat"
        >
          <span className="flex items-baseline justify-between gap-2 font-mono text-[11px] text-fg-muted">
            <span className="truncate tracking-[0.06em] uppercase">Participation</span>
            <span className="whitespace-nowrap">{e.participation ?? "—"} %</span>
          </span>
          <span aria-hidden="true" className="relative mt-1 block h-1.5 overflow-hidden bg-[#F4EFE8] shadow-[inset_0_0_0_1px_var(--color-sand-200)]">
            <span
              className="absolute inset-y-0 left-0"
              style={{ width: `${e.participation ?? 0}%`, background: "linear-gradient(90deg, #7FA6E0, #2238F0)" }}
            />
          </span>
        </span>
      </span>
    </Link>
    </Partage>
  );
}
