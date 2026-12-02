import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CartePapier from "@/components/CartePapier";
import Hemicycle from "@/components/Hemicycle";
import Partage from "@/components/Partage";
import Compteur from "@/components/Compteur";
import Morph from "@/components/Morph";
import VotesDeputes, { type LigneVote } from "@/components/VotesDeputes";
import VoteBar, { SeuilEtoile, VoteSwatch } from "@/components/ui/VoteBar";
import { ELUS } from "@/lib/elus";
import { GRAIN } from "@/lib/paper";
import { getScrutin, SCRUTINS_META, type GroupeVote } from "@/lib/scrutins";
import type { VotePosition } from "@/lib/votes";
import TitreFiche from "@/components/TitreFiche";
import { FicheAmendement } from "@/components/BlocAmendements";

/**
 * Ballot detail page (wireframe p.2-3), REAL data, editorial layout:
 * - full-width hero: title + verdict + « En bref » on the left, the
 *   hemicycle as the hero image on the right, on the white page;
 * - 01 · groups sorted into three camps (pour / abstention / contre);
 * - 02 · each MP's vote (filterable table);
 * - bill concerned + official source on white cards with a corner orb.
 */

const fmt = (n: number) => n.toLocaleString("fr-FR");
const jjmmaaaa = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
const ELU_PAR_UID = new Map(ELUS.map((e) => [Number(e.uid.replace("PA", "")), e]));

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const s = getScrutin((await params).id);
  return { title: s ? `${s.titreCourt} · POPolitics` : "Scrutin introuvable · POPolitics" };
}

/** Share of the group's expressed votes equal to its majority position. */
function cohesion(g: GroupeVote) {
  const exp = g.pour.length + g.contre.length + g.abstention.length;
  if (!exp) return null;
  return Math.round((100 * Math.max(g.pour.length, g.contre.length, g.abstention.length)) / exp);
}

/** Section heading: mono index + serif title (editorial rhythm). */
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

export default async function PageScrutin({ params }: { params: Promise<{ id: string }> }) {
  const s = getScrutin((await params).id);
  if (!s) notFound();
  const { pour, contre, abstention, nonVotants } = s.decompte;
  const adopte = s.sort === "adopté";
  const moc = s.type === "MOC";
  // censure: measured against the absolute majority; otherwise pour vs contre
  const ecart =
    moc && s.requis
      ? adopte
        ? `${fmt(pour - s.requis)} voix au-dessus du seuil`
        : `${fmt(s.requis - pour)} voix manquantes`
      : `${fmt(Math.abs(pour - contre))} voix d'écart`;

  // one line per MP who appears in the ballot
  const lignes: LigneVote[] = s.groupes.flatMap((g) =>
    (["pour", "contre", "abstention", "nonVotants"] as const).flatMap((k) =>
      g[k].map((uid) => {
        const e = ELU_PAR_UID.get(uid);
        const position: VotePosition = k === "nonVotants" ? "non-votant" : k;
        return {
          uid,
          nom: e?.nom ?? "Député(e) n'étant plus en fonction",
          id: e?.id ?? null,
          photo: e?.photo ?? null,
          groupe: g.abrege,
          groupeCouleur: g.couleur,
          position,
          atypique:
            g.abrege !== "NI" && g.position && position !== "non-votant" && position !== g.position ? g.position : null,
          delegation: g.delegation.includes(uid),
        };
      }),
    ),
  );
  lignes.sort((a, b) => a.nom.localeCompare(b.nom, "fr"));

  // seat order of the hemicycle: pour, abstention, contre, non-votants,
  // group by group inside each position (MPs of a group sit together)
  const sieges = (["pour", "abstention", "contre", "nonVotants"] as const).flatMap((k) => s.groupes.flatMap((g) => g[k]));
  const nb = (k: "pour" | "contre" | "abstention" | "nonVotants") => s.groupes.reduce((n, g) => n + g[k].length, 0);

  // groups sorted into camps; split groups and non-inscrits apart
  const partage = (g: GroupeVote) => g.abrege === "NI" || !g.position || (cohesion(g) ?? 0) < 50;
  const camps = (["pour", "abstention", "contre"] as const).map((pos) => ({
    pos,
    groupes: s.groupes.filter((g) => !partage(g) && g.position === pos),
  }));
  const partages = s.groupes.filter(partage);

  return (
    <div className="overflow-x-clip">
      {/* ───────── HERO ───────── */}
      <section className="relative">

        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 pt-6 pb-16 md:px-8 lg:grid-cols-[1.15fr_1fr] lg:gap-14 lg:pb-20">
          <div className="min-w-0">
            <nav aria-label="Fil d'Ariane" className="font-mono text-xs text-fg-muted">
              <Link href="/scrutins" className="underline decoration-sand-400 underline-offset-4 hover:text-brand">
                Scrutins
              </Link>
              <span aria-hidden="true" className="mx-2">›</span>
              <span aria-current="page">n° {s.numero}</span>
            </nav>

            <p className="mt-10 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] tracking-[0.08em] text-fg-muted uppercase">
              <span className="border border-ink-950 px-2 py-0.5 text-fg">{s.typeLibelle}</span>
              <span>{jjmmaaaa(s.date)}</span>
              {s.demandeur && <span>· demandé par {s.demandeur}</span>}
            </p>
            {/* shared with the card / list row: the title morphs in from there */}
            <Partage name={`scrutin-titre-${s.numero}`}>
              <TitreFiche titre={s.titreCourt} nature className="mt-5" />
            </Partage>

            <p className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 animate-[ficheIn_.4s_cubic-bezier(.2,.8,.2,1)_.3s_both] motion-reduce:animate-none">
              <span
                aria-hidden="true"
                className="relative size-3.5 shrink-0 overflow-hidden"
                style={{ backgroundColor: adopte ? "var(--color-blue-500)" : "var(--color-red-500)" }}
              >
                <span className="absolute inset-0 mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
              </span>
              <span className="text-[20px] font-semibold text-fg">{adopte ? "Adopté" : "Rejeté"}</span>
              <span className="text-[17px] text-fg-muted">{ecart}</span>
            </p>

            {/* « En bref »: the red star of the logo as a quote mark */}
            <section aria-labelledby="en-bref" className="mt-10 flex gap-4 animate-[ficheIn_.4s_cubic-bezier(.2,.8,.2,1)_.3s_both] motion-reduce:animate-none">
              <Morph name="etoile" color="var(--color-deco)" duration={18} className="mt-1.5 size-5 shrink-0" style={{ filter: "blur(0.4px)" }} />
              <div>
                <h2 id="en-bref" className="font-mono text-[11px] tracking-[0.08em] text-fg-muted uppercase">En bref</h2>
                <p className="mt-2 font-serif text-[22px] leading-[30px] text-fg md:text-[24px] md:leading-[32px]">{s.enBref}</p>
                <p className="mt-2 font-mono text-[11px] text-fg-muted">
                  Rédigé automatiquement à partir du décompte officiel · gabarit fixe, sans IA générative
                </p>
              </div>
            </section>

            <p className="mt-8 border-t border-dashed border-sand-400 pt-4 text-sm leading-relaxed text-fg-muted animate-[ficheIn_.4s_cubic-bezier(.2,.8,.2,1)_.3s_both] motion-reduce:animate-none">
              <span className="mr-2 font-mono text-[11px] tracking-[0.08em] uppercase">Intitulé officiel</span>
              {s.titre}
            </p>
          </div>

          {/* hemicycle = hero image */}
          <div className="flex flex-col justify-center lg:pt-16">
            <h2 id="decompte" className="sr-only">Décompte global</h2>
            <div className="mx-auto w-full max-w-[520px]">
              {/* counts from the nominative lists, so that each seat's colour
                  is its MP's vote (the official count can differ by a few) */}
              <Hemicycle
                pour={nb("pour")}
                contre={nb("contre")}
                abstention={nb("abstention")}
                nonVotants={nb("nonVotants")}
                sieges={sieges}
                atypiques={lignes.filter((l) => l.atypique).map((l) => l.uid)}
              />
              <p className="mt-2 text-center sm:-mt-[4.5rem]">
                <span className="font-serif text-[52px] leading-none text-fg md:text-[64px]">
                  <Compteur valeur={s.votants} duree={1400} />
                </span>
                <span className="font-serif text-[26px] text-fg-muted"> / 577</span>
                <span className="mt-1 block font-mono text-[11px] text-fg-muted">députés ayant voté</span>
              </p>
            </div>
            <dl className="mx-auto mt-8 grid w-full max-w-[520px] grid-cols-4 border-t border-ink-950">
              {(
                [
                  ["pour", "Pour", pour],
                  ["abstention", "Abst.", abstention],
                  ["contre", "Contre", contre],
                  ["non-votant", "Non-vot.", nonVotants],
                ] as [VotePosition, string, number][]
              ).map(([pos, lib, n], i) => (
                <div key={pos} className={`pt-3 ${i ? "border-l border-border pl-3" : ""}`}>
                  <dt className="flex items-center gap-1.5 font-mono text-[11px] text-fg-muted">
                    {pos === "non-votant" ? (
                      <span aria-hidden="true" className="size-2 bg-sand-400" />
                    ) : (
                      <VoteSwatch position={pos} className="size-2" />
                    )}
                    {lib}
                  </dt>
                  <dd
                    className={`mt-1 font-serif text-[34px] leading-none md:text-[40px] ${
                      pos === "pour" ? "text-vote-pour-text" : pos === "contre" ? "text-vote-contre-text" : "text-fg"
                    }`}
                  >
                    <Compteur valeur={n} duree={1400} />
                  </dd>
                </div>
              ))}
            </dl>
            <div className="mx-auto mt-4 flex w-full max-w-[520px] flex-wrap gap-x-5 gap-y-1 font-mono text-[11px] text-fg-muted">
              {s.requis && (
                <span className="inline-flex items-center gap-1.5">
                  <SeuilEtoile className="size-2.5" />
                  {moc ? "majorité absolue requise" : "majorité requise"} : {fmt(s.requis)}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="size-2 bg-sand-200" /> siège vide = absent
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pb-20 md:px-8 animate-[ficheIn_.4s_cubic-bezier(.2,.8,.2,1)_.3s_both] motion-reduce:animate-none">
        {/* ───────── 01 · THE AMENDMENT (amendment ballots) ───────── */}
        {s.amendement && (
          <section aria-labelledby="amendement" className="mb-20">
            <Titre n="01" id="amendement" aside="Le texte proposé, tel que déposé par son auteur. Données : Assemblée nationale.">
              L&apos;amendement
            </Titre>
            <FicheAmendement am={s.amendement} />
          </section>
        )}

        {/* ───────── GROUPS IN CAMPS ───────── */}
        <section aria-labelledby="groupes">
          <Titre n={s.amendement ? "02" : "01"} id="groupes" aside="Cohésion : part des votes du groupe identiques à sa position majoritaire, calculée à partir des votes nominatifs.">
            Comment chaque groupe a voté
          </Titre>
          <div className="mt-8 grid gap-8 md:grid-cols-3 md:gap-6">
            {camps.map(({ pos, groupes }) => (
              <div key={pos}>
                <p className="flex items-center justify-between border-b border-border pb-2">
                  <span className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.08em] text-fg uppercase">
                    <VoteSwatch position={pos} className="size-2.5" />
                    {pos === "pour" ? "Ont voté pour" : pos === "contre" ? "Ont voté contre" : "Se sont abstenus"}
                  </span>
                  <span className="font-mono text-[11px] text-fg-muted">
                    {groupes.length} groupe{groupes.length > 1 ? "s" : ""}
                  </span>
                </p>
                {groupes.length === 0 ? (
                  <p className="py-4 text-sm text-fg-muted">Aucun groupe.</p>
                ) : (
                  <ul>
                    {groupes.map((g) => (
                      <CarteGroupe key={g.ref} g={g} />
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
          {partages.length > 0 && (
            <div className="mt-8">
              <p className="border-b border-border pb-2 font-mono text-[11px] tracking-[0.08em] text-fg-muted uppercase">
                Groupes partagés et non-inscrits
              </p>
              <ul className="grid gap-x-6 md:grid-cols-3">
                {partages.map((g) => (
                  <CarteGroupe key={g.ref} g={g} />
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* ───────── 02 · EACH MP ───────── */}
        <section aria-labelledby="deputes" className="mt-20">
          <Titre n={s.amendement ? "03" : "02"} id="deputes" aside="Un vote est atypique quand il diffère de la majorité de son groupe.">
            Le vote de chaque député
          </Titre>
          <div className="mt-8">
            <VotesDeputes lignes={lignes} groupes={s.groupes.map((g) => g.abrege)} />
          </div>
        </section>

        {/* ───────── BILL + SOURCE ───────── */}
        <div className="mt-20 grid gap-4 md:grid-cols-2">
          {s.dossier && (
            <CartePapier
              href={`/textes/${s.dossier.ref}`}
              label="Texte concerné"
              titre={s.dossier.libelle}
              note="Où en est le texte, et tous ses scrutins"
              variant="orbe-bleu"
            />
          )}
          <CartePapier
            href={`https://www.assemblee-nationale.fr/dyn/17/scrutins/${s.numero}`}
            label="Source officielle"
            titre={`Le scrutin n° ${s.numero} sur assemblee-nationale.fr`}
            note="Décompte nominatif publié par l'Assemblée nationale"
            variant="orbe-rouge"
          />
        </div>

        <p className="mt-16 border-t border-border pt-4 font-mono text-[11px] text-fg-muted">
          Données : Assemblée nationale (Open Data) · à jour au {jjmmaaaa(SCRUTINS_META.generatedAt)}
        </p>
      </div>
    </div>
  );
}

/** One group: sigle in serif, full name, split bar over its members, cohesion. */
function CarteGroupe({ g }: { g: GroupeVote }) {
  const c = cohesion(g);
  return (
    <li className="border-b border-border py-4">
      <div className="flex items-baseline justify-between gap-3">
        <span className="flex min-w-0 items-baseline gap-2">
          {g.couleur && <span aria-hidden="true" className="size-2.5 shrink-0 self-center" style={{ backgroundColor: g.couleur }} />}
          <span className="font-serif text-[24px] leading-none text-fg">{g.abrege}</span>
        </span>
        <span className="shrink-0 font-serif text-[24px] leading-none text-brand">
          {c === null ? "—" : c}
          <span className="ml-0.5 font-mono text-[11px] text-fg-muted">{c === null ? "" : "% cohésion"}</span>
        </span>
      </div>
      <p className="mt-1 truncate text-xs text-fg-muted">
        {g.nom} · {g.membres} membres
      </p>
      <VoteBar
        decompte={{ pour: g.pour.length, contre: g.contre.length, abstention: g.abstention.length, nonVotants: g.nonVotants.length }}
        base={g.membres}
        showLegend={false}
        className="mt-3"
      />
      <p className="mt-1.5 font-mono text-[11px] text-fg-muted">
        <span className="text-vote-pour-text">{g.pour.length} pour</span> ·{" "}
        <span className="text-vote-contre-text">{g.contre.length} contre</span> · {g.abstention.length} abst.
      </p>
    </li>
  );
}
