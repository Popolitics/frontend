/**
 * TEMPORARY (front-end development only): retrieval done in the front while
 * ia-service has no chat route. See design.md, « Données et IA : solutions
 * temporaires ».
 *
 * SERVER ONLY: what the assistant (Mistral, lib/llm.ts) is allowed to know for one question.
 * The data is chosen by code, not by the model (no tools): the page being
 * viewed, plus the MPs and ballots the question names. Each piece comes
 * with its source, shown under the answer. Nothing outside these blocks
 * may be stated about a vote or an MP (see SYSTEME).
 */
import { ELUS, trouverElus, type Elu } from "@/lib/elus";
import { getScrutin, SCRUTINS_INDEX, SCRUTINS_META } from "@/lib/scrutins";
import { getTexte } from "@/lib/textes";
import { getFiche } from "@/lib/fiches";

export type PageAssistant = { type: "scrutin" | "depute" | "texte" | "autre"; id?: string };
export type Source = { label: string; href: string; externe?: boolean };

const AN = "https://www.assemblee-nationale.fr/dyn";
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const jj = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;

export const SYSTEME = `Tu es l'assistant de POPolitics, un site qui rend lisibles les votes et l'activité des députés de l'Assemblée nationale, à partir de ses données officielles (open data).

Règles, sans exception :
- Pour tout fait sur un vote, un texte, un groupe ou un député, appuie-toi uniquement sur les blocs <donnees> fournis avec la question. Si l'information n'y est pas, dis-le simplement et indique où la trouver sur le site (la page du scrutin, la fiche du député, la liste des scrutins) ; n'invente jamais de chiffre, de date ni de position.
- Tu peux expliquer en termes généraux le fonctionnement de l'Assemblée (vote solennel, amendement, motion de censure, commission, 49.3…), sans l'attribuer à un cas précis absent des données.
- Neutralité stricte : tu ne donnes jamais de conseil de vote, ni d'avis sur un parti, un élu ou un texte. Si on te le demande, refuse en une phrase aimable et propose de montrer comment chaque groupe a voté, pour que la personne se fasse son propre avis.
- Réponds en français, clairement, pour quelqu'un qui ne connaît pas le jargon parlementaire. Court : 120 mots au plus sauf si on te demande le détail.
- Mise en forme : texte simple, paragraphes courts, listes numérotées « 1. » si utile. Pas de titres, pas de gras, pas de tableaux, pas de liens (les sources sont affichées à part).
- Si la personne demande « mon député » sans indiquer de nom ni de code postal, demande-lui son code postal.`;

function lignesElu(e: Elu, detail: boolean) {
  const f = getFiche(e.id);
  const l = [
    `Député(e) : ${e.nom} (${e.civilite === "Mme" ? "députée" : "député"}), groupe ${e.groupe} (${e.groupeAbrege})${e.parti ? `, parti ${e.parti.nom}` : ""}, ${e.circonscription}, en mandat depuis ${e.depuis}.`,
    `Participation aux scrutins publics : ${e.participation ?? "inconnue"} %. Votes alignés avec son groupe : ${f?.alignement ?? "inconnu"} % (sur ${f?.votesExprimes ?? "?"} votes exprimés), ${f?.nbEcarts ?? "?"} votes différents de la majorité de son groupe.`,
  ];
  if (f?.commission) l.push(`Commission : ${f.commission.nom} (${f.commission.qualite}).`);
  if (f && detail) {
    l.push("Derniers votes : " + f.derniersVotes.map((v) => `${jj(v.date)} « ${v.titre} » (${v.sort}) : ${v.position}`).join(" ; "));
    if (f.derniersEcarts.length)
      l.push("Derniers votes contre son groupe : " + f.derniersEcarts.map((v) => `${jj(v.date)} « ${v.titre} » : ${v.position}, groupe ${v.groupe}`).join(" ; "));
  }
  return l.join("\n");
}

function lignesScrutin(numero: number) {
  const s = getScrutin(String(numero));
  if (!s) return null;
  const groupes = s.groupes
    .map((g) => `${g.abrege} (${g.membres} membres) : ${g.pour.length} pour, ${g.contre.length} contre, ${g.abstention.length} abst., position ${g.abrege === "NI" ? "aucune (non-inscrits)" : (g.position ?? "partagée")}`)
    .join(" ; ");
  return [
    `Scrutin n° ${s.numero} du ${jj(s.date)} (${s.typeLibelle}) : « ${s.titreCourt} ».`,
    `Intitulé officiel : ${s.titre}`,
    `Résultat : ${s.sort}. ${s.decompte.pour} pour, ${s.decompte.contre} contre, ${s.decompte.abstention} abstentions, ${s.decompte.nonVotants} non-votants ; ${s.votants} votants${s.requis ? `, majorité requise ${s.requis}` : ""}.`,
    `Par groupe : ${groupes}.`,
    s.dossier ? `Texte concerné : ${s.dossier.libelle}.` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

const MOTS_VIDES = new Set(
  "alors aussi avec avoir cette comment dans depuis donc elle elles entre est-ce faire leur leurs mais merci notre pourquoi quand quel quelle quelles quels sans selon sont sous texte votre vote votes voter vous combien pour parle".split(" "),
);

/** Ballots whose short title shares the most words with the question. */
function scrutinsCites(question: string) {
  const q = norm(question);
  // "les derniers votes solennels", "les motions de censure": by type
  if (/solennel/.test(q)) return SCRUTINS_INDEX.filter((s) => s.type === "SPS").slice(0, 5);
  if (/censure/.test(q)) return SCRUTINS_INDEX.filter((s) => s.type === "MOC").slice(0, 3);
  const mots = q
    .split(/[^a-z0-9]+/)
    .filter((m) => m.length >= 5 && !MOTS_VIDES.has(m));
  if (!mots.length) return [];
  return SCRUTINS_INDEX.map((s) => {
    const t = norm(s.titreCourt);
    const score = mots.filter((m) => t.includes(m)).length + (s.type !== "SPO" ? 0.5 : 0);
    return { s, score };
  })
    .filter((x) => x.score >= 1)
    .sort((a, b) => b.score - a.score || b.s.date.localeCompare(a.s.date))
    .slice(0, 4)
    .map((x) => x.s);
}

/** MPs named in the question (full name or family name), or matching a postal code. */
function elusCites(question: string) {
  const q = norm(question);
  const cp = q.match(/\b\d{5}\b/);
  const parCp = cp ? trouverElus(cp[0]) : [];
  const parNom = ELUS.filter((e) => {
    const nom = norm(e.nom);
    const famille = norm(e.nomTri);
    return q.includes(nom) || (famille.length >= 4 && new RegExp(`\\b${famille.replace(/[^a-z0-9 -]/g, "")}\\b`).test(q));
  });
  return [...new Set([...parCp, ...parNom])].slice(0, 4);
}

/**
 * Data blocks and sources for one question. `question` is the user's latest
 * messages joined (so a postal code given in a follow-up still counts).
 */
export function contexte(page: PageAssistant, question: string) {
  const blocs: string[] = [];
  const sources: Source[] = [];
  let titrePage: string | undefined;

  if (page.type === "scrutin" && page.id && /^\d+$/.test(page.id)) {
    const l = lignesScrutin(Number(page.id));
    const s = getScrutin(page.id);
    if (l && s) {
      titrePage = s.titreCourt;
      blocs.push(`Page consultée (scrutin) :\n${l}`);
      sources.push({ label: `Scrutin n° ${s.numero}`, href: `/scrutins/${s.numero}` });
      sources.push({ label: "Scrutin officiel", href: `${AN}/17/scrutins/${s.numero}`, externe: true });
    }
  } else if (page.type === "depute" && page.id) {
    const e = ELUS.find((x) => x.id === page.id);
    if (e) {
      titrePage = e.nom;
      blocs.push(`Page consultée (fiche député) :\n${lignesElu(e, true)}`);
      sources.push({ label: `Fiche · ${e.nom}`, href: `/deputes/${e.id}` });
      sources.push({ label: "Fiche officielle", href: `${AN}/deputes/${e.uid}`, externe: true });
    }
  } else if (page.type === "texte" && page.id) {
    const t = getTexte(page.id);
    if (t) {
      titrePage = t.titre;
      blocs.push(
        `Page consultée (texte) : « ${t.titre} », ${t.statut === "en-cours" ? "pas encore voté dans son ensemble" : `${t.statut === "adopte" ? "adopté" : "rejeté"} lors du vote sur l'ensemble`} ; ${t.scrutins.length} scrutins publics du ${jj(t.premier)} au ${jj(t.dernier)}, dont ${t.adoptes} adoptés.\n` +
          (t.ensemble ? `${lignesScrutin(t.ensemble.numero)}\n` : "") +
          "Derniers scrutins : " +
          t.scrutins
            .slice(0, 12)
            .map((s) => `${jj(s.date)} « ${s.titreCourt} » ${s.sort} (${s.decompte.pour} pour, ${s.decompte.contre} contre)`)
            .join(" ; "),
      );
      sources.push({ label: `Texte · ${t.titre}`, href: `/textes/${t.ref}` });
      sources.push({ label: "Dossier officiel", href: `${AN}/17/dossiers/${t.ref}`, externe: true });
    }
  }

  for (const e of elusCites(question)) {
    if (page.type === "depute" && page.id === e.id) continue;
    blocs.push(`Député(e) cité(e) dans la question :\n${lignesElu(e, true)}`);
    sources.push({ label: `Fiche · ${e.nom}`, href: `/deputes/${e.id}` });
  }
  for (const s of scrutinsCites(question)) {
    if (page.type === "scrutin" && page.id === String(s.numero)) continue;
    const l = lignesScrutin(s.numero);
    if (!l) continue;
    blocs.push(`Scrutin lié à la question :\n${l}`);
    sources.push({ label: `Scrutin n° ${s.numero}`, href: `/scrutins/${s.numero}` });
  }

  blocs.push(
    `Repères : données de l'Assemblée nationale (17e législature) à jour au ${jj(SCRUTINS_META.generatedAt)} ; ${ELUS.length} députés en fonction ; le site détaille les ${SCRUTINS_INDEX.length} scrutins les plus récents ou importants.`,
  );
  return { donnees: blocs.map((b) => `<donnees>\n${b}\n</donnees>`).join("\n"), sources: sources.slice(0, 6), titrePage };
}

export { relances } from "@/lib/relances";
