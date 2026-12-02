/**
 * Page title for a ballot or a text. Instrument Serif is condensed: at 60 px
 * a long official title becomes a wall of tight lines. So:
 * - the size follows the length (short titles stay big, long ones shrink);
 * - looser leading, a little tracking, balanced lines, limited measure;
 * - on a ballot, the kind of vote before « · » (« Amendement n° 17 »,
 *   « Article 3 »…) moves to a small sans line above the title.
 */
const NATURE = /^(Amendement|Sous-amendement|Article|Vote sur l'ensemble|Motion|Déclaration)/;

function taille(n: number) {
  if (n <= 45) return "text-[40px] leading-[1.08] md:text-[60px]";
  if (n <= 90) return "text-[34px] leading-[1.12] md:text-[48px]";
  if (n <= 150) return "text-[30px] leading-[1.15] md:text-[40px]";
  return "text-[28px] leading-[1.18] md:text-[34px]";
}

export default function TitreFiche({ titre, nature = false, className = "" }: { titre: string; nature?: boolean; className?: string }) {
  const i = titre.indexOf(" · ");
  const [avant, apres] = nature && i > 0 && NATURE.test(titre) ? [titre.slice(0, i), titre.slice(i + 3)] : [null, titre];
  return (
    <h1 className={`max-w-4xl text-brand ${className}`}>
      {avant && (
        <span className="mb-2 block font-sans text-lg font-medium tracking-normal text-fg-muted md:text-xl">
          {avant}
          <span className="sr-only"> · </span>
        </span>
      )}
      <span className={`block font-serif tracking-[0.01em] text-balance ${taille(apres.length)}`}>{apres}</span>
    </h1>
  );
}
