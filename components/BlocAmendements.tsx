import Link from "next/link";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import { GRAIN } from "@/lib/paper";
import { ETATS, urlAmendement, type Amendement, type AmendementsTexte } from "@/lib/amendements";

/**
 * « Les amendements » on the bill page (server component):
 * - one sentence with the totals, then the outcome breakdown as a single
 *   grainy bar (same object as the Assembly composition on /deputes);
 * - who files them: one bar per group, the adopted part in the « pour »
 *   colour; where: séance or committee;
 * - the adopted amendments (what actually changed the text), most recent
 *   first, 8 by default, all with ?amendements=tous.
 */

const fmt = (n: number) => n.toLocaleString("fr-FR");
const jjmm = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
const pluriel = (n: number, s: string, p = `${s}s`) => `${fmt(n)} ${n > 1 ? p : s}`;
const APERCU = 8;

function Carre({ couleur, className = "size-2.5" }: { couleur: string | null; className?: string }) {
  return (
    <span aria-hidden="true" className={`relative inline-block shrink-0 overflow-hidden ${className}`} style={{ backgroundColor: couleur ?? "var(--color-sand-400)" }}>
      <span className="absolute inset-0 mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
    </span>
  );
}

export default function BlocAmendements({ a, tous, base }: { a: AmendementsTexte; tous: boolean; base: string }) {
  const adoptes = a.etats.adopte ?? 0;
  const etats = ETATS.filter((e) => a.etats[e.id]);
  const max = Math.max(...a.groupes.map((g) => g.deposes));
  const vue = tous ? a.adoptes : a.adoptes.slice(0, APERCU);

  return (
    <div className="mt-8">
      <p className="max-w-3xl font-serif text-[28px] leading-[34px] text-fg">
        {pluriel(a.total, "amendement")} déposé{a.total > 1 ? "s" : ""},{" "}
        <span className="text-vote-pour-text">
          {pluriel(adoptes, "adopté")}
        </span>
        {a.total ? ` (${Math.round((100 * adoptes) / a.total)} %)` : ""}.
      </p>

      {/* outcome breakdown */}
      <div aria-hidden="true" className="relative mt-6 flex h-6 w-full gap-[2px] overflow-hidden">
        {etats.map((e) => (
          <span key={e.id} title={`${e.label} : ${fmt(a.etats[e.id]!)}`} style={{ width: `${(100 * a.etats[e.id]!) / a.total}%`, backgroundColor: e.couleur }} />
        ))}
        <span className="pointer-events-none absolute inset-0 mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-fg-muted">
        {etats.map((e) => (
          <li key={e.id} className="inline-flex items-center gap-2">
            <Carre couleur={e.couleur} />
            {e.label}
            <span className="font-mono text-[11px]">{fmt(a.etats[e.id]!)}</span>
          </li>
        ))}
      </ul>

      <div className="mt-12 grid gap-10 lg:grid-cols-[1.6fr_1fr]">
        {/* who */}
        <div>
          <h3 className="font-mono text-[11px] tracking-[0.08em] text-fg-muted uppercase">Qui les dépose</h3>
          <ul className="mt-4 border-t border-ink-950">
            {a.groupes.map((g) => (
              <li key={g.abrege} title={g.nom} className="grid grid-cols-[4.5rem_1fr_8.5rem] items-center gap-x-4 border-b border-border py-2.5">
                <span className="inline-flex items-center gap-2 font-mono text-xs text-fg">
                  <Carre couleur={g.couleur} />
                  {g.abrege}
                </span>
                <span aria-hidden="true" className="relative block h-2.5 overflow-hidden bg-[#F4EFE8] shadow-[inset_0_0_0_1px_var(--color-sand-200)]">
                  <span className="absolute inset-y-0 left-0 bg-sand-400" style={{ width: `${(100 * g.deposes) / max}%` }} />
                  <span className="absolute inset-y-0 left-0 bg-vote-pour" style={{ width: `${(100 * g.adoptes) / max}%` }} />
                  <span className="absolute inset-0 mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
                </span>
                <span className="text-right font-mono text-[11px] whitespace-nowrap text-fg-muted">
                  {fmt(g.deposes)} · <span className="text-vote-pour-text">{fmt(g.adoptes)} adopté{g.adoptes > 1 ? "s" : ""}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* where */}
        <div>
          <h3 className="font-mono text-[11px] tracking-[0.08em] text-fg-muted uppercase">Où ils sont examinés</h3>
          <ul className="mt-4 border-t border-ink-950">
            {a.lieux.map((l) => (
              <li key={l.nom} className="flex items-baseline justify-between gap-4 border-b border-border py-2.5">
                <span className="text-sm text-fg">{l.nom}</span>
                <span className="font-mono text-[11px] whitespace-nowrap text-fg-muted">
                  {fmt(l.deposes)} · <span className="text-vote-pour-text">{fmt(l.adoptes)} adopté{l.adoptes > 1 ? "s" : ""}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-fg-muted">
            En commission, les députés de la commission réécrivent d&apos;abord le texte ; la séance publique examine
            ensuite cette version avec tous les députés.
          </p>
        </div>
      </div>

      {/* adopted */}
      {a.adoptes.length > 0 && (
        <div className="mt-14">
          <h3 className="font-serif text-[26px] leading-[30px] text-fg">Ce que les amendements adoptés ont changé</h3>
          <ol className="mt-5 border-t border-ink-950">
            {vue.map((am) => (
              <LigneAmendement key={am.uid} am={am} />
            ))}
          </ol>
          {a.adoptes.length > APERCU && (
            <p className="mt-5 font-mono text-xs">
              <Link
                href={tous ? `${base}#amendements` : `${base}?amendements=tous#amendements`}
                scroll={false}
                className="text-brand underline decoration-deco decoration-2 underline-offset-[6px]"
              >
                {tous ? "Réduire la liste" : `Voir les ${fmt(a.adoptes.length)} amendements adoptés →`}
              </Link>
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/** One amendment: n°, body and article, exposé, who signed, links. */
export function LigneAmendement({ am, sansDate = false }: { am: Amendement; sansDate?: boolean }) {
  return (
    <li className={`grid gap-x-6 border-b border-border py-5 ${sansDate ? "" : "md:grid-cols-[5rem_1fr]"}`}>
      {!sansDate && <p className="mb-1 font-mono text-xs text-fg-muted md:mb-0">{am.date ? jjmm(am.date) : "—"}</p>}
      <div className="min-w-0">
        <p className="font-mono text-[11px] tracking-[0.06em] text-fg-muted uppercase">
          N° {am.numero} · {am.lieu}
          {am.article && ` · ${am.article}`}
        </p>
        {am.expose && <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-fg">{am.expose}</p>}
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-fg-muted">
          <span className="inline-flex items-center gap-1.5">
            <Carre couleur={am.couleur} className="size-2" />
            {am.auteurId ? (
              <Link href={`/deputes/${am.auteurId}`} className="underline decoration-sand-400 underline-offset-4 hover:text-brand">
                {am.signataires}
              </Link>
            ) : (
              am.signataires
            )}
          </span>
          {am.cosignataires > 0 && <span className="font-mono text-[11px]">+ {pluriel(am.cosignataires, "cosignataire")}</span>}
        </p>
        <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 font-mono text-[11px]">
          {am.scrutin && (
            <Link href={`/scrutins/${am.scrutin}`} className="text-brand underline decoration-sand-400 underline-offset-4 hover:decoration-deco">
              Scrutin n° {am.scrutin} →
            </Link>
          )}
          <a
            href={urlAmendement(am.uid)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-fg-muted underline decoration-sand-400 underline-offset-4 hover:text-brand"
          >
            Texte officiel
            <ArrowUpRight size={11} aria-hidden="true" />
            <span className="sr-only">(nouvel onglet)</span>
          </a>
        </p>
      </div>
    </li>
  );
}

/**
 * The amendment behind a ballot (ballot page): its « exposé sommaire » set
 * as the argument, who filed it, and what it changes in the text (the
 * « dispositif ») on a cream paper sheet.
 */
export function FicheAmendement({ am }: { am: Amendement }) {
  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[1.5fr_1fr]">
      <div>
        <p className="font-mono text-[11px] tracking-[0.08em] text-fg-muted uppercase">Ce que dit son auteur</p>
        <p className="mt-3 max-w-3xl font-serif text-[22px] leading-[31px] text-fg md:text-[24px] md:leading-[34px]">
          {am.expose || "L'auteur n'a pas publié d'exposé des motifs."}
        </p>
        <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-t border-border pt-4 text-sm">
          <dt className="font-mono text-[11px] tracking-[0.06em] text-fg-muted uppercase">Déposé par</dt>
          <dd className="inline-flex flex-wrap items-center gap-x-2 text-fg">
            <Carre couleur={am.couleur} className="size-2" />
            {am.auteurId ? (
              <Link href={`/deputes/${am.auteurId}`} className="underline decoration-sand-400 underline-offset-4 hover:text-brand">
                {am.signataires}
              </Link>
            ) : (
              am.signataires
            )}
            {am.cosignataires > 0 && <span className="font-mono text-[11px] text-fg-muted">+ {pluriel(am.cosignataires, "cosignataire")}</span>}
          </dd>
          {am.article && (
            <>
              <dt className="font-mono text-[11px] tracking-[0.06em] text-fg-muted uppercase">Porte sur</dt>
              <dd className="text-fg">{am.article.replace(/\bART\./, "l'article").toLowerCase().replace(/^./, (c) => c.toUpperCase())}</dd>
            </>
          )}
          <dt className="font-mono text-[11px] tracking-[0.06em] text-fg-muted uppercase">Examiné en</dt>
          <dd className="text-fg">{am.lieu.toLowerCase()}</dd>
        </dl>
      </div>
      {am.dispositif && (
        <div className="relative self-start border border-border bg-[#F4EFE8] p-6">
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-40 mix-blend-multiply" style={{ backgroundImage: GRAIN }} />
          <p className="relative font-mono text-[11px] tracking-[0.08em] text-fg-muted uppercase">Ce qu&apos;il change dans le texte</p>
          <p className="relative mt-3 text-[15px] leading-relaxed text-fg">{am.dispositif}</p>
          <a
            href={urlAmendement(am.uid)}
            target="_blank"
            rel="noopener noreferrer"
            className="relative mt-4 inline-flex items-center gap-1 font-mono text-[11px] text-brand underline decoration-deco decoration-2 underline-offset-[6px]"
          >
            Texte officiel de l&apos;amendement
            <ArrowUpRight size={11} aria-hidden="true" />
            <span className="sr-only">(nouvel onglet)</span>
          </a>
        </div>
      )}
    </div>
  );
}
