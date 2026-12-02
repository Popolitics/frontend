import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CartePapier from "@/components/CartePapier";
import LigneScrutin from "@/components/LigneScrutin";
import VoteBar from "@/components/ui/VoteBar";
import { GRAIN } from "@/lib/paper";
import { SCRUTINS_META } from "@/lib/scrutins";
import { getTexte, STATUTS } from "@/lib/textes";
import TitreFiche from "@/components/TitreFiche";
import BlocAmendements from "@/components/BlocAmendements";
import { getAmendementsTexte } from "@/lib/amendements";

/**
 * Bill page: where the bill stands (latest vote on the whole text), key
 * figures, its amendments (outcomes, who files them, the adopted ones), then
 * every ballot on it grouped by sitting day, as in /scrutins.
 * The official dossier (full legislative path) is linked at the bottom.
 */

const fmt = (n: number) => n.toLocaleString("fr-FR");
const jjmmaaaa = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
const JOURS = ["Dim.", "Lun.", "Mar.", "Mer.", "Jeu.", "Ven.", "Sam."];
const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

export async function generateMetadata({ params }: { params: Promise<{ ref: string }> }): Promise<Metadata> {
  const t = getTexte((await params).ref);
  return { title: t ? `${t.titre} · POPolitics` : "Texte introuvable · POPolitics" };
}

/** Section heading: mono index + serif title (same rhythm as the ballot page). */
function Titre({ n, id, children, aside }: { n: string; id: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b border-ink-950 pb-4">
      <h2 id={id} className="flex items-baseline gap-4 font-serif text-h2 text-fg md:text-h2-lg">
        <span aria-hidden="true" className="font-mono text-xs text-deco">{n}</span>
        {children}
      </h2>
      {aside && <p className="max-w-md font-mono text-[11px] text-fg-muted">{aside}</p>}
    </div>
  );
}

export default async function PageTexte({
  params,
  searchParams,
}: {
  params: Promise<{ ref: string }>;
  searchParams?: Promise<{ amendements?: string }>;
}) {
  const t = getTexte((await params).ref);
  if (!t) notFound();
  const amdts = getAmendementsTexte(t.ref);
  const tousAmdts = (await searchParams)?.amendements === "tous";
  const st = STATUTS[t.statut];
  const n = t.scrutins.length;
  const e = t.ensemble;

  // "Amendement n° 36 · <bill>" → "Amendement n° 36": the bill is the page title
  const sansTexte = (titre: string) => titre.split(" · ")[0] || titre;

  const jours: [string, typeof t.scrutins][] = [];
  for (const s of t.scrutins) {
    const last = jours[jours.length - 1];
    if (last && last[0] === s.date) last[1].push(s);
    else jours.push([s.date, [s]]);
  }

  const chiffres = [
    { v: fmt(n), l: `scrutin${n > 1 ? "s" : ""} public${n > 1 ? "s" : ""}` },
    { v: fmt(t.adoptes), l: `adopté${t.adoptes > 1 ? "s" : ""}` },
    { v: fmt(n - t.adoptes), l: `rejeté${n - t.adoptes > 1 ? "s" : ""}` },
    { v: String(jours.length), l: `jour${jours.length > 1 ? "s" : ""} de vote` },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 md:px-8">
      {/* HERO */}
      <header className="pt-6">
        <nav aria-label="Fil d'Ariane" className="font-mono text-xs text-fg-muted">
          <Link href="/textes" className="underline decoration-sand-400 underline-offset-4 hover:text-brand">
            Textes
          </Link>
          <span aria-hidden="true" className="mx-2">›</span>
          <span aria-current="page">Dossier législatif</span>
        </nav>

        <p className="mt-10 font-mono text-[11px] tracking-[0.08em] text-fg-muted uppercase">
          Dossier législatif ·{" "}
          {t.premier === t.dernier
            ? `votes le ${jjmmaaaa(t.dernier)}`
            : `votes du ${jjmmaaaa(t.premier)} au ${jjmmaaaa(t.dernier)}`}
        </p>
        <TitreFiche titre={t.titre} className="mt-5" />

        <p className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span aria-hidden="true" className="relative size-3 shrink-0 overflow-hidden" style={{ backgroundColor: st.couleur }}>
            <span className="absolute inset-0 mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
          </span>
          <span className="text-lg font-semibold text-fg">{st.label}</span>
          {e && <span className="font-mono text-xs text-fg-muted">vote sur l&apos;ensemble du {jjmmaaaa(e.date)}</span>}
        </p>

        <dl className="mt-10 grid grid-cols-2 border-y border-ink-950 md:grid-cols-4">
          {chiffres.map((c, i) => (
            <div key={c.l} className={`py-5 ${i % 2 ? "pl-5" : ""} md:pl-5 md:first:pl-0 ${i ? "md:border-l md:border-border" : ""}`}>
              <dt className="sr-only">{c.l}</dt>
              <dd>
                <span className="block font-serif text-[48px] leading-none text-brand">{c.v}</span>
                <span className="mt-1.5 block font-mono text-[11px] tracking-[0.06em] text-fg-muted uppercase">{c.l}</span>
              </dd>
            </div>
          ))}
        </dl>
      </header>

      {/* 01 · VOTE ON THE WHOLE TEXT */}
      <section aria-labelledby="ensemble" className="mt-20">
        <Titre n="01" id="ensemble" aside="Le vote qui décide si l'Assemblée adopte le texte, après l'examen des articles et amendements.">
          Le vote sur l&apos;ensemble
        </Titre>
        {e ? (
          <div className="mt-8 grid gap-8 md:grid-cols-[1fr_1.2fr] md:items-center">
            <p className="font-serif text-[28px] leading-[34px] text-fg">
              {e.sort === "adopté" ? "Adopté" : "Rejeté"} par{" "}
              <span className="text-vote-pour-text">{fmt(e.decompte.pour)} voix pour</span>,{" "}
              <span className="text-vote-contre-text">{fmt(e.decompte.contre)} contre</span>
              {e.decompte.abstention > 0 && ` et ${fmt(e.decompte.abstention)} abstentions`}.
            </p>
            <div>
              <VoteBar decompte={e.decompte} seuil={e.requis ?? undefined} />
              <Link
                href={`/scrutins/${e.numero}`}
                className="mt-4 inline-block font-mono text-xs text-brand underline decoration-deco decoration-2 underline-offset-[6px]"
              >
                Voir le vote de chaque groupe et de chaque député →
              </Link>
            </div>
          </div>
        ) : (
          <p className="mt-8 max-w-2xl text-lg text-fg-muted">
            L&apos;Assemblée n&apos;a pas encore voté sur l&apos;ensemble de ce texte. Les scrutins ci-dessous portent sur
            ses articles, ses amendements ou des motions de procédure.
          </p>
        )}
      </section>

      {/* 02 · AMENDMENTS */}
      {amdts && (
        <section aria-labelledby="amendements-titre" id="amendements" className="mt-20 scroll-mt-24">
          <Titre
            n="02"
            id="amendements-titre"
            aside="Les propositions de modification du texte, en commission puis en séance. Celles qui sont adoptées réécrivent le texte."
          >
            Les amendements
          </Titre>
          <BlocAmendements a={amdts} tous={tousAmdts} base={`/textes/${t.ref}`} />
        </section>
      )}

      {/* 03 · EVERY BALLOT */}
      <section aria-labelledby="scrutins" className="mt-20">
        <Titre n={amdts ? "03" : "02"} id="scrutins" aside="Du plus récent au plus ancien. Chaque scrutin détaille le vote des groupes et des députés.">
          Tous les scrutins
        </Titre>
        <div>
          {jours.map(([date, items]) => {
            const d = new Date(`${date}T12:00:00`);
            return (
              <section key={date} aria-label={`Séance du ${date}`} className="grid gap-x-8 border-b border-border py-6 last:border-b-0 md:grid-cols-[7rem_1fr]">
                <p className="mb-3 flex items-baseline gap-3 md:sticky md:top-24 md:mb-0 md:block md:self-start">
                  <span className="block font-serif text-[48px] leading-none text-brand">{date.slice(8, 10)}</span>
                  <span className="mt-1.5 block font-mono text-[11px] tracking-[0.06em] text-fg-muted uppercase">
                    {JOURS[d.getDay()]} {MOIS[d.getMonth()]} {d.getFullYear()}
                  </span>
                </p>
                <ol>
                  {items.map((s) => (
                    <LigneScrutin key={s.numero} s={s} titre={sansTexte(s.titreCourt)} />
                  ))}
                </ol>
              </section>
            );
          })}
        </div>
      </section>

      {/* OFFICIAL SOURCE */}
      <div className="mt-20 grid gap-4 md:grid-cols-2">
        <CartePapier
          href={`https://www.assemblee-nationale.fr/dyn/17/dossiers/${t.ref}`}
          label="Source officielle"
          titre="Le dossier législatif sur assemblee-nationale.fr"
          note="Parcours complet du texte, rapports et versions successives"
          variant="orbe-rouge"
        />
      </div>

      <p className="mt-16 border-t border-border pt-4 font-mono text-[11px] text-fg-muted">
        Seuls les scrutins publics sont comptés (les votes à main levée ne sont pas publiés nominativement). Données :
        Assemblée nationale (Open Data) · à jour au {jjmmaaaa(SCRUTINS_META.generatedAt)}
      </p>
    </div>
  );
}
