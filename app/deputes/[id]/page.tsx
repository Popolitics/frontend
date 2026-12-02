import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import GrainyBlur from "@/components/GrainyBlur";
import Partage from "@/components/Partage";
import Compteur from "@/components/Compteur";
import FriseActivite from "@/components/FriseActivite";
import { PartiBadge } from "@/components/CarteElu";
import { OrbLink } from "@/components/ui/OrbButton";
import { SeuilEtoile, VoteSwatch } from "@/components/ui/VoteBar";
import { ELUS, type Elu } from "@/lib/elus";
import { GRAIN } from "@/lib/paper";
import { POSITION_LABEL, type VotePosition } from "@/lib/votes";
import { scrutinExiste } from "@/lib/scrutins";
import { getTexte } from "@/lib/textes";
import { urlAmendement } from "@/lib/amendements";
import { FICHES_META, getFiche, MOYENNES, type Fiche } from "@/lib/fiches";

/**
 * MP detail page (wireframe p.4), REAL data only (design.md): identity,
 * « En bref » written from the indicators with a fixed template, key
 * figures against the Assembly average, latest votes, votes against the
 * group, amendments (filed, adopted, the latest adopted ones), activity
 * (current mandates).
 */


const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const fmt = (n: number) => n.toLocaleString("fr-FR");
const jjmm = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
const jjmmaaaa = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
const moisAnnee = (d: string) => `${MOIS[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`;

/** « a voté pour », « s'est abstenue »… agreed with the MP's gender. */
function verbe(pos: VotePosition | null, f: boolean) {
  if (pos === "abstention") return f ? "s'est abstenue" : "s'est abstenu";
  if (pos === "non-votant") return "n'a pas pris part au vote";
  return `a voté ${pos}`;
}

export function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  return params.then(({ id }) => {
    const e = ELUS.find((x) => x.id === id);
    return { title: e ? `${e.nom} · POPolitics` : "Député introuvable · POPolitics" };
  });
}

export default async function FicheDepute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const elu = ELUS.find((e) => e.id === id);
  const fiche = getFiche(id);
  if (!elu || !fiche) notFound();
  const f = elu.civilite === "Mme";
  const Il = f ? "Elle" : "Il";

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 md:px-8">
      <nav aria-label="Fil d'Ariane" className="pt-6 font-mono text-xs text-fg-muted">
        <Link href="/deputes" className="underline decoration-sand-400 underline-offset-4 hover:text-brand">
          Députés
        </Link>
        <span aria-hidden="true" className="mx-2">›</span>
        <span aria-current="page">{elu.nom}</span>
      </nav>

      <Entete elu={elu} fiche={fiche} />

      {/* the rest of the page fades in once the header has landed (the
          shared-element morph from /deputes, ~0.5 s) */}
      <div className="animate-[ficheIn_.4s_cubic-bezier(.2,.8,.2,1)_.3s_both] motion-reduce:animate-none">

      {/* EN BREF: fixed template from the indicators, no generative AI */}
      <section aria-labelledby="en-bref" className="mt-8 border-l-2 border-deco pl-5 md:pl-6">
        <h2 id="en-bref" className="font-mono text-[11px] tracking-[0.08em] text-fg-muted uppercase">En bref</h2>
        <p className="mt-2 max-w-4xl font-serif text-[22px] leading-[30px] text-brand md:text-[26px] md:leading-[34px]">
          {elu.nom} a participé à {elu.participation ?? "—"} % des scrutins
          {fiche.alignement !== null && <> et a voté comme son groupe dans {fiche.alignement} % des cas</>}.
        </p>
        <p className="mt-2 font-mono text-[11px] text-fg-muted">
          Rédigé automatiquement à partir des indicateurs (gabarit fixe, sans IA générative) ·{" "}
          <Link href="/methode" className="underline decoration-sand-400 underline-offset-4 hover:text-brand">
            comment c&apos;est calculé
          </Link>
        </p>
      </section>

      {/* EN CHIFFRES */}
      <section aria-labelledby="chiffres" className="mt-14">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h2 id="chiffres" className="font-serif text-h2 text-fg">En chiffres</h2>
          <p className="font-mono text-xs text-fg-muted">
            Depuis le début du mandat ·{" "}
            <Link href="/methode" className="underline decoration-sand-400 underline-offset-4 hover:text-brand">
              comment c&apos;est calculé
            </Link>
          </p>
        </div>
        <ul className="mt-6 grid gap-px border border-border bg-border md:grid-cols-3">
          <Chiffre
            label="Participation aux scrutins"
            valeur={elu.participation}
            moyenne={MOYENNES.participation}
            note="Tous les scrutins publics, amendements compris"
          />
          <Chiffre
            label="Votes alignés avec son groupe"
            valeur={fiche.alignement}
            moyenne={MOYENNES.alignement}
            note={`Sur ${fmt(fiche.votesExprimes)} votes exprimés`}
          />
          <ChiffreAmendements a={fiche.amendements} moyenne={MOYENNES.amendementsDeposes} />
        </ul>
      </section>

      <div className="mt-14 grid gap-10 lg:grid-cols-[1.7fr_1fr]">
        {/* SES DERNIERS VOTES */}
        <section aria-labelledby="votes">
          <h2 id="votes" className="font-serif text-h2 text-fg">Ses derniers votes</h2>
          <ol className="mt-6 border-t border-ink-950">
            {fiche.derniersVotes.map((v) => (
              <li key={v.numero} className="grid grid-cols-[3.25rem_1fr_auto] items-baseline gap-x-4 border-b border-border py-3.5">
                <span className="font-mono text-xs text-fg-muted">{jjmm(v.date)}</span>
                <span className="min-w-0">
                  {scrutinExiste(v.numero) ? (
                    <Partage name={`scrutin-titre-${v.numero}`}>
                      <Link
                        href={`/scrutins/${v.numero}`}
                        className="line-clamp-2 text-[15px] leading-snug text-fg underline decoration-transparent underline-offset-4 transition-colors hover:text-brand hover:decoration-deco"
                      >
                        {v.titre}
                      </Link>
                    </Partage>
                  ) : (
                    <span className="line-clamp-2 text-[15px] leading-snug text-fg">{v.titre}</span>
                  )}
                  <span className="mt-0.5 block font-mono text-[11px] text-fg-muted">
                    Scrutin n° {v.numero} · {v.sort}
                    {v.solennel && " · vote solennel"}
                  </span>
                </span>
                <Position pos={v.position} />
              </li>
            ))}
          </ol>
        </section>

        {/* QUAND IL S'ÉCARTE DE SON GROUPE */}
        <section aria-labelledby="ecarts" className="relative self-start overflow-hidden border border-border p-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-[45%] -right-[45%] aspect-square w-[100%] opacity-80"
            style={{
              maskImage: "radial-gradient(closest-side, #000 35%, transparent)",
              WebkitMaskImage: "radial-gradient(closest-side, #000 35%, transparent)",
            }}
          >
            <GrainyBlur variant="orbe-rouge" className="h-full w-full" />
          </div>
          <h2 id="ecarts" className="relative font-serif text-[26px] leading-[30px] text-fg">
            Quand {Il.toLowerCase()} s&apos;écarte de son groupe
          </h2>
          <p className="relative mt-4">
            <span className="font-serif text-[48px] leading-none text-brand">
              <Compteur valeur={fiche.nbEcarts} />
            </span>{" "}
            <span className="text-sm text-fg-muted">
              votes sur {fmt(fiche.votesExprimes)} différents de la majorité de son groupe
            </span>
          </p>
          {fiche.derniersEcarts.length > 0 && (
            <ul className="relative mt-5 border-t border-dashed border-border">
              {fiche.derniersEcarts.map((v) => (
                <li key={v.numero} className="border-b border-dashed border-border py-3">
                  {scrutinExiste(v.numero) ? (
                    <Link
                      href={`/scrutins/${v.numero}`}
                      className="line-clamp-2 text-[15px] leading-snug font-medium text-fg underline decoration-transparent underline-offset-4 hover:text-brand hover:decoration-deco"
                    >
                      {v.titre}
                    </Link>
                  ) : (
                    <p className="line-clamp-2 text-[15px] leading-snug font-medium text-fg">{v.titre}</p>
                  )}
                  <p className="mt-1 font-mono text-[11px] text-fg-muted">
                    {jjmm(v.date)} · {Il} {verbe(v.position, f)} · son groupe {verbe(v.groupe, false)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* SES AMENDEMENTS ADOPTÉS */}
      {fiche.amendements.derniersAdoptes.length > 0 && (
        <section aria-labelledby="amendements" className="mt-20">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b border-ink-950 pb-4">
            <h2 id="amendements" className="font-serif text-h2 text-fg">Ses derniers amendements adoptés</h2>
            <p className="font-mono text-[11px] text-fg-muted">
              {fmt(fiche.amendements.adoptes)} adopté{fiche.amendements.adoptes > 1 ? "s" : ""} sur{" "}
              {fmt(fiche.amendements.deposes)} déposés comme premier signataire
            </p>
          </div>
          <ol>
            {fiche.amendements.derniersAdoptes.map((am) => {
              const texte = getTexte(am.dossier);
              return (
                <li key={am.uid} className="grid gap-x-6 border-b border-border py-5 md:grid-cols-[5rem_1fr]">
                  <p className="mb-1 font-mono text-xs text-fg-muted md:mb-0">{am.date ? jjmm(am.date) : "—"}</p>
                  <div className="min-w-0">
                    {texte ? (
                      <Link
                        href={`/textes/${texte.ref}#amendements`}
                        className="font-serif text-[22px] leading-[27px] text-brand underline decoration-transparent underline-offset-4 hover:decoration-deco"
                      >
                        {texte.titre}
                      </Link>
                    ) : (
                      <p className="font-serif text-[22px] leading-[27px] text-brand">{am.dossierTitre ?? "Texte non identifié"}</p>
                    )}
                    <p className="mt-1.5 font-mono text-[11px] tracking-[0.06em] text-fg-muted uppercase">
                      N° {am.numero} · {am.lieu}
                      {am.article && ` · ${am.article}`}
                    </p>
                    {am.expose && <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-fg">{am.expose}</p>}
                    <a
                      href={urlAmendement(am.uid)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 font-mono text-[11px] text-fg-muted underline decoration-sand-400 underline-offset-4 hover:text-brand"
                    >
                      Texte officiel
                      <ArrowUpRight size={11} aria-hidden="true" />
                      <span className="sr-only">(nouvel onglet)</span>
                    </a>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {/* ACTIVITÉ: current mandates, most recent first, as a scroll-drawn timeline */}
      {fiche.activite.length > 0 && (
        <section aria-labelledby="activite" className="mt-20">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b border-ink-950 pb-4">
            <h2 id="activite" className="font-serif text-h2 text-fg">Activité</h2>
            <p className="font-mono text-[11px] text-fg-muted">
              {fiche.activite.length} mandat{fiche.activite.length > 1 ? "s" : ""} en cours · commissions, missions et
              groupes d&apos;études
            </p>
          </div>
          <FriseActivite activite={fiche.activite} />
        </section>
      )}

      <p className="mt-16 border-t border-border pt-4 font-mono text-[11px] text-fg-muted">
        Données : Assemblée nationale (Open Data) · à jour au {jjmmaaaa(FICHES_META.generatedAt)}
      </p>
      </div>
    </div>
  );
}

/** Identity block: official portrait, group, name, constituency, commission. */
function Entete({ elu, fiche }: { elu: Elu; fiche: Fiche }) {
  const f = elu.civilite === "Mme";
  // shared elements with the MP's tile in /deputes (<Partage>): card,
  // portrait, group and name morph from the list into this header
  return (
    <Partage name={`elu-carte-${elu.id}`}>
    <header className="relative mt-6 overflow-hidden border border-border bg-surface">
      {/* grainy orb from the corner, as on the scrutin cards */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-[55%] -right-[14%] aspect-square w-[34%] min-w-[260px] opacity-80"
        style={{
          maskImage: "radial-gradient(closest-side, #000 35%, transparent)",
          WebkitMaskImage: "radial-gradient(closest-side, #000 35%, transparent)",
        }}
      >
        <GrainyBlur variant="orbe-bleu" className="h-full w-full" />
      </div>

      <div className="relative grid gap-6 p-6 md:grid-cols-[auto_1fr_auto] md:items-start md:gap-8 md:p-8">
        <Partage name={`elu-photo-${elu.id}`}>
          <div className="h-[164px] w-[132px] shrink-0 border-[6px] border-[#F4EFE8] bg-[#F4EFE8]">
            <Image src={elu.photo} alt={`Portrait officiel de ${elu.nom}`} width={132} height={164} unoptimized className="h-full w-full object-cover" />
          </div>
        </Partage>

        <div className="min-w-0">
          <Partage name={`elu-groupe-${elu.id}`}>
            <p className="flex w-fit items-center gap-2 text-label font-medium tracking-[0.08em] text-fg-muted uppercase">
              {elu.groupeCouleur && (
                <span aria-hidden="true" className="inline-block size-2.5" style={{ backgroundColor: elu.groupeCouleur }} />
              )}
              {elu.groupe}
            </p>
          </Partage>
          <Partage name={`elu-nom-${elu.id}`}>
            <h1 className="mt-2 w-fit font-serif text-h1 text-brand md:text-[64px] md:leading-[64px]">{elu.nom}</h1>
          </Partage>
          <p className="mt-3 text-fg">
            {f ? "Députée" : "Député"} de {elu.departement}, {elu.numCirco === 1 ? "1re" : `${elu.numCirco}e`} circonscription
            <span className="text-fg-muted"> · en mandat depuis {moisAnnee(fiche.debutMandat)}</span>
          </p>
          {fiche.commission && (
            <p className="mt-1 text-sm text-fg-muted">
              {fiche.commission.nom}
              {fiche.commission.qualite !== "Membre" && ` · ${fiche.commission.qualite}`}
            </p>
          )}
          {elu.profession && <p className="mt-1 font-mono text-[11px] text-fg-muted">{elu.profession}</p>}
        </div>

        <div className="flex flex-col items-start gap-4 md:items-end">
          {elu.parti && <PartiBadge parti={elu.parti} />}
          <OrbLink href={`/inscription?suivre=${elu.id}`}>Suivre {f ? "cette députée" : "ce député"}</OrbLink>
          <a
            href={`https://www.assemblee-nationale.fr/dyn/deputes/${elu.uid}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-sm text-brand underline decoration-sand-400 underline-offset-4 hover:decoration-deco"
          >
            Fiche officielle <ArrowUpRight size={14} aria-hidden="true" />
            <span className="sr-only">(nouvel onglet)</span>
          </a>
        </div>
      </div>
    </header>
    </Partage>
  );
}

/** Key figure: big serif value, grainy gauge, star = Assembly average. */
/**
 * Amendments filed as first author: count against the Assembly average (bar
 * scaled to 3× the average, the adopted part in the « pour » colour).
 */
function ChiffreAmendements({ a, moyenne }: { a: Fiche["amendements"]; moyenne: number }) {
  const echelle = Math.max(a.deposes, moyenne * 3, 1);
  return (
    <li className="bg-surface p-6">
      <p className="text-sm text-fg-muted">Amendements déposés</p>
      <p className="mt-3 font-serif text-[48px] leading-none text-brand">
        <Compteur valeur={a.deposes} />
      </p>
      <div className="relative mt-6" aria-hidden="true">
        <div className="relative h-2.5 overflow-hidden bg-[#F4EFE8] shadow-[inset_0_0_0_1px_var(--color-sand-200)]">
          <span className="absolute inset-y-0 left-0 bg-[#7FA6E0]" style={{ width: `${(100 * a.deposes) / echelle}%` }} />
          <span
            className="absolute inset-y-0 left-0"
            style={{
              width: `${(100 * a.adoptes) / echelle}%`,
              background: "radial-gradient(140% 260% at 0% 30%, #2238F0, #1D1A63)",
            }}
          />
          <span className="absolute inset-0 mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
        </div>
        <span
          className="absolute -top-[13px] -bottom-1.5 flex w-3 -translate-x-1/2 flex-col items-center"
          style={{ left: `${(100 * moyenne) / echelle}%` }}
        >
          <SeuilEtoile className="size-2.5 shrink-0" />
          <span className="w-px flex-1 bg-ink-950" />
        </span>
      </div>
      <p className="mt-3 flex items-center gap-1.5 font-mono text-[11px] text-fg-muted">
        <SeuilEtoile className="size-2.5" /> moyenne de l&apos;Assemblée : {fmt(moyenne)}
      </p>
      <p className="mt-1 font-mono text-[11px] text-fg-muted">
        dont <span className="text-brand">{fmt(a.adoptes)} adopté{a.adoptes > 1 ? "s" : ""}</span> · et{" "}
        {fmt(a.cosignes)} cosigné{a.cosignes > 1 ? "s" : ""}
      </p>
    </li>
  );
}

function Chiffre({ label, valeur, moyenne, note }: { label: string; valeur: number | null; moyenne: number; note: string }) {
  return (
    <li className="bg-surface p-6">
      <p className="text-sm text-fg-muted">{label}</p>
      <p className="mt-3 font-serif text-[48px] leading-none text-brand">
        {valeur === null ? "—" : <Compteur valeur={valeur} />}
        <span className="ml-1 text-[28px]">%</span>
      </p>
      <div className="relative mt-6" aria-hidden="true">
        <div className="relative h-2.5 overflow-hidden bg-[#F4EFE8] shadow-[inset_0_0_0_1px_var(--color-sand-200)]">
          <span
            className="absolute inset-y-0 left-0"
            style={{
              width: `${valeur ?? 0}%`,
              background: "radial-gradient(140% 260% at 0% 30%, #7FA6E0, #2238F0 60%, #1D1A63)",
            }}
          />
          <span className="absolute inset-0 mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
        </div>
        <span
          className="absolute -top-[13px] -bottom-1.5 flex w-3 -translate-x-1/2 flex-col items-center"
          style={{ left: `${moyenne}%` }}
        >
          <SeuilEtoile className="size-2.5 shrink-0" />
          <span className="w-px flex-1 bg-ink-950" />
        </span>
      </div>
      <p className="mt-3 flex items-center gap-1.5 font-mono text-[11px] text-fg-muted">
        <SeuilEtoile className="size-2.5" /> moyenne de l&apos;Assemblée : {moyenne} %
      </p>
      <p className="mt-1 font-mono text-[11px] text-fg-muted">{note}</p>
    </li>
  );
}

function Position({ pos }: { pos: VotePosition }) {
  const color =
    pos === "pour" ? "text-vote-pour-text" : pos === "contre" ? "text-vote-contre-text" : "text-fg-muted";
  return (
    <span className={`inline-flex items-center gap-1.5 justify-self-end text-sm font-medium whitespace-nowrap ${color}`}>
      {pos !== "non-votant" && <VoteSwatch position={pos} className="size-2.5" />}
      {POSITION_LABEL[pos]}
    </span>
  );
}
