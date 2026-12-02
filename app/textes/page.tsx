import type { Metadata } from "next";
import Link from "next/link";
import RechercheLive from "@/components/RechercheLive";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import VoteBar from "@/components/ui/VoteBar";
import { GRAIN } from "@/lib/paper";
import { SCRUTINS_META } from "@/lib/scrutins";
import { getTextes, STATUTS, type Statut, type Texte } from "@/lib/textes";

export const metadata: Metadata = { title: "Textes · POPolitics" };

/**
 * Bill list (no wireframe page: designed in the site's DA, like /scrutins).
 * A bill is rebuilt from the ballots that reference it (lib/textes.ts).
 * Server rendered, filters in the URL: status, accent-insensitive search,
 * pages of 20. Each row says where the bill stands and how the vote on the
 * whole text went, when there was one.
 */

const PAR_PAGE = 20;
const fmt = (n: number) => n.toLocaleString("fr-FR");
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const jjmm = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
const jjmmaaaa = (d: string) => `${jjmm(d)}/${d.slice(0, 4)}`;

const STATUT_FILTRES: { id: "" | Statut; label: string }[] = [
  { id: "", label: "Tous" },
  { id: "adopte", label: "Adoptés" },
  { id: "rejete", label: "Rejetés" },
  { id: "en-cours", label: "En discussion" },
];

type Params = { statut?: string; q?: string; page?: string };

function url(p: Params, patch: Partial<Params>) {
  const next = { ...p, ...patch };
  const qs = new URLSearchParams(Object.entries(next).filter(([, v]) => v) as [string, string][]);
  const str = qs.toString();
  return str ? `/textes?${str}` : "/textes";
}

export default async function ListeTextes({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
  const tous = getTextes();
  const statut = STATUT_FILTRES.find((s) => s.id === (p.statut ?? "")) ?? STATUT_FILTRES[0];
  const q = norm((p.q ?? "").trim());
  const liste = tous.filter((t) => (!statut.id || t.statut === statut.id) && (!q || norm(t.titre).includes(q)));
  const pages = Math.max(1, Math.ceil(liste.length / PAR_PAGE));
  const page = Math.min(Math.max(1, Number(p.page) || 1), pages);
  const vue = liste.slice((page - 1) * PAR_PAGE, page * PAR_PAGE);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 md:px-8">
      {/* HEADER */}
      <header className="pt-12 md:pt-16">
        <p className="font-mono text-[11px] tracking-[0.08em] text-fg-muted uppercase">
          Assemblée nationale · 17e législature
        </p>
        <h1 className="mt-3 font-serif text-[56px] leading-none text-brand md:text-[88px]">Textes</h1>
        <p className="mt-5 max-w-2xl text-lg text-fg-muted">
          Les projets et propositions de loi débattus à l&apos;Assemblée : où en est chaque texte, et tous les votes
          qui l&apos;ont façonné.
        </p>
      </header>

      {/* FILTERS */}
      <div className="mt-10 border-y border-ink-950 py-5">
        <RechercheLive label="Rechercher un texte" placeholder="Logement, pharmacies, budget…" />
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="font-mono text-[11px] tracking-[0.08em] text-fg-muted uppercase">Statut</span>
          {STATUT_FILTRES.map((it) => {
            const on = it.id === statut.id;
            return (
              <Link
                key={it.id}
                href={url(p, { statut: it.id, page: "" })}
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
      </div>

      <p className="mt-6 font-mono text-xs text-fg-muted" aria-live="polite">
        {liste.length ? `${fmt(liste.length)} texte${liste.length > 1 ? "s" : ""}` : "Aucun texte ne correspond"}
        {liste.length > PAR_PAGE && ` · page ${page} sur ${pages}`}
      </p>

      <ol className="mt-4 border-t border-border">
        {vue.map((t) => (
          <LigneTexte key={t.ref} t={t} />
        ))}
      </ol>

      {/* PAGINATION */}
      {pages > 1 && (
        <nav aria-label="Pagination" className="mt-6 flex items-center justify-between border-t border-ink-950 pt-5 font-mono text-xs">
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
        Un texte apparaît ici dès qu&apos;un scrutin public porte sur lui. « Adopté » ou « rejeté » renvoie au dernier vote
        sur l&apos;ensemble du texte à l&apos;Assemblée, pas à sa promulgation. Données : Assemblée nationale (Open Data) ·
        à jour au {jjmmaaaa(SCRUTINS_META.generatedAt)}
      </p>
    </div>
  );
}

/** One bill: ballot count and period, serif title, status, vote on the whole text. */
function LigneTexte({ t }: { t: Texte }) {
  const st = STATUTS[t.statut];
  const n = t.scrutins.length;
  const periode = t.premier === t.dernier ? `le ${jjmm(t.dernier)}` : `du ${jjmm(t.premier)} au ${jjmm(t.dernier)}`;
  return (
    <li className="border-b border-border">
      <Link href={`/textes/${t.ref}`} className="group grid gap-x-8 gap-y-3 py-5 md:grid-cols-[1fr_240px] md:items-center">
        <span className="min-w-0">
          <span className="font-mono text-[11px] tracking-[0.06em] text-fg-muted uppercase">
            {fmt(n)} scrutin{n > 1 ? "s" : ""} · {periode}
          </span>
          <span className="mt-1.5 block font-serif text-[24px] leading-[29px] text-brand">
            <span className="bg-[linear-gradient(var(--color-deco),var(--color-deco))] bg-[length:0%_2px] bg-[position:0_100%] bg-no-repeat transition-[background-size] duration-500 group-hover:bg-[length:100%_2px] motion-reduce:transition-none">
              {t.titre}
            </span>
          </span>
          <span className="mt-2 flex flex-wrap items-center gap-x-2 text-sm">
            <span aria-hidden="true" className="relative size-2.5 shrink-0 overflow-hidden" style={{ backgroundColor: st.couleur }}>
              <span className="absolute inset-0 mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
            </span>
            <span className="font-semibold text-fg">{st.label}</span>
            {t.ensemble && (
              <span className="font-mono text-[11px] text-fg-muted">
                le {jjmm(t.ensemble.date)} ·{" "}
                <span className="text-vote-pour-text">{fmt(t.ensemble.decompte.pour)} pour</span> ·{" "}
                <span className="text-vote-contre-text">{fmt(t.ensemble.decompte.contre)} contre</span>
              </span>
            )}
          </span>
        </span>
        <span className="flex items-center gap-3">
          {t.ensemble ? (
            <VoteBar decompte={t.ensemble.decompte} seuil={t.ensemble.requis ?? undefined} showLegend={false} className="flex-1" />
          ) : (
            <span className="flex-1 font-mono text-[11px] text-fg-muted">Pas encore de vote sur l&apos;ensemble</span>
          )}
          <ArrowRight
            size={16}
            aria-hidden="true"
            className="shrink-0 text-fg-muted transition-transform group-hover:translate-x-1 group-hover:text-brand"
          />
        </span>
      </Link>
    </li>
  );
}
