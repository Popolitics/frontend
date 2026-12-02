import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import GrainyBlur from "@/components/GrainyBlur";
import HeroElu from "@/components/HeroElu";
import ScrutinCard from "@/components/ScrutinCard";
import ThemesGrid from "@/components/ThemesGrid";
import { OrbLink } from "@/components/ui/OrbButton";
import { Eyebrow } from "@/components/ui/Badge";
import { AGENDA, THEMES } from "@/lib/mock-accueil";
import { scrutinsMarquants } from "@/lib/scrutins";
import { SeuilEtoile, VoteSwatch } from "@/components/ui/VoteBar";
import { POSITION_LABEL, type VotePosition } from "@/lib/votes";

// Blue and red orbs alternate from one card to the next (see /lab-grain).

const slug = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function SectionTitle({ children, link }: { children: React.ReactNode; link?: { href: string; label: string } }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-4">
      <h2 className="font-serif text-h2 text-fg md:text-h2-lg">{children}</h2>
      {link && (
        <Link href={link.href} className="group inline-flex items-center gap-2 font-medium text-brand">
          {link.label}
          <ArrowRight size={18} aria-hidden="true" className="transition-transform group-hover:translate-x-1" />
        </Link>
      )}
    </div>
  );
}

export default function Home() {
  // real ballots: the most notable of the last week of sittings
  const semaine = scrutinsMarquants(4);
  return (
    <>
      <HeroElu />

      {/* This week */}
      <section className="mx-auto max-w-7xl px-4 py-16 md:px-8">
        <Eyebrow>Du {semaine.du} au {semaine.au} · {semaine.cartes.length} scrutins marquants</Eyebrow>
        <div className="mt-3" />
        <SectionTitle link={{ href: "/scrutins", label: "Tous les scrutins" }}>
          Cette semaine à l&apos;Assemblée
        </SectionTitle>
        {/* subgrid: header, title, figures and « En bref » rows line up
            from one card to the next */}
        <ul className="mt-8 grid gap-x-4 sm:grid-cols-2 lg:grid-cols-4">
          {semaine.cartes.map((s) => (
            <li key={s.id} className="row-span-5 grid grid-rows-subgrid gap-0 pb-4">
              <ScrutinCard scrutin={s} />
            </li>
          ))}
        </ul>
        <ul className="mt-1 flex flex-wrap gap-x-6 gap-y-1 font-mono text-xs text-fg-muted" aria-label="Légende">
          {(["pour", "contre", "abstention"] as VotePosition[]).map((p) => (
            <li key={p} className="inline-flex items-center gap-2">
              <VoteSwatch position={p} className="size-2.5" />
              {POSITION_LABEL[p]}
            </li>
          ))}
          <li className="inline-flex items-center gap-2">
            <SeuilEtoile className="size-2.5" />
            Seuil à atteindre
          </li>
        </ul>
      </section>

      {/* Agenda + themes */}
      <section className="mx-auto grid max-w-7xl gap-12 px-4 py-16 md:px-8 lg:grid-cols-[1.6fr_1fr]">
        <div>
          <SectionTitle>Bientôt au vote</SectionTitle>
          {/* Editorial agenda: big serif date, serif title (focal point),
              step underneath; the votes are marked by the logo's star */}
          <ol className="mt-8 border-t border-ink-950">
            {AGENDA.map((a) => (
              <li
                key={a.titre}
                className="grid grid-cols-[4.5rem_1fr] gap-x-5 gap-y-2 border-b border-border py-5 sm:grid-cols-[5.5rem_1fr_auto] sm:gap-x-8"
              >
                <p className="row-span-2 sm:row-span-1">
                  <span className="block font-serif text-[44px] leading-none text-brand">{a.date}</span>
                  <span className="mt-1.5 block font-mono text-[11px] tracking-[0.06em] text-fg-muted uppercase">
                    {a.jour} {a.mois}
                  </span>
                </p>
                <div className="min-w-0">
                  <p className="font-serif text-[22px] leading-[27px] text-fg">{a.titre}</p>
                  <p className={`mt-2 flex items-center gap-2 text-sm ${a.vote ? "font-semibold text-fg" : "text-fg-muted"}`}>
                    {a.vote ? (
                      <SeuilEtoile className="size-3 shrink-0" />
                    ) : (
                      <span aria-hidden="true" className="size-2 shrink-0 border border-sand-400" />
                    )}
                    {a.etape}
                  </p>
                </div>
                <Link
                  href={`/scrutins?theme=${slug(a.theme)}`}
                  className="self-start font-mono text-[11px] tracking-[0.06em] text-fg-muted uppercase underline decoration-sand-400 underline-offset-4 transition-colors hover:text-brand hover:decoration-deco sm:pt-1"
                >
                  {a.theme}
                </Link>
              </li>
            ))}
          </ol>
          <p className="mt-3 flex items-center gap-2 font-mono text-[11px] text-fg-muted">
            <SeuilEtoile className="size-2.5" /> vote des députés
            <span aria-hidden="true" className="ml-4 size-2 border border-sand-400" /> débat ou examen
          </p>
        </div>
        <div>
          <SectionTitle>Explorer par thème</SectionTitle>
          <div className="mt-8">
            <ThemesGrid themes={THEMES} href={(t) => `/scrutins?theme=${slug(t)}`} />
          </div>
        </div>
      </section>

      {/* Account CTA: block in the blue orb's pale colour, the orb fills the
          right half and dissolves to the left (no seam). */}
      <section className="mx-auto max-w-7xl px-4 pt-8 pb-24 md:px-8">
        <div className="relative overflow-hidden bg-[#E8ECF3] md:min-h-[380px]">
          <div
            className="absolute inset-y-0 right-0 w-full md:aspect-[452/396] md:w-auto"
            style={{
              maskImage: "linear-gradient(to right, transparent, #000 25%)",
              WebkitMaskImage: "linear-gradient(to right, transparent, #000 25%)",
            }}
          >
            <GrainyBlur variant="orbe-bleu" className="h-full w-full opacity-40 md:opacity-100" />
          </div>
          <div className="relative flex flex-col justify-center gap-6 p-8 md:min-h-[380px] md:max-w-[55%] md:p-12">
            <Eyebrow>Gratuit · sans mot de passe · sans publicité</Eyebrow>
            <p className="font-serif text-h2 text-brand md:text-h2-lg">
              Suivez vos élus, recevez une alerte quand ça compte.
            </p>
            <OrbLink href="/inscription" className="self-start">
              Créer mon compte
            </OrbLink>
          </div>
        </div>
      </section>
    </>
  );
}
