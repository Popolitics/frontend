/**
 * PLACEHOLDER DATA for the home page, to replace with the API
 * (GET /api/accueil → scrutins[5], agenda; GET /api/themes).
 * Fields follow the wireframes (scrutin.date, .type, .titre_simplifie…).
 */
import type { ScrutinResume } from "@/components/ScrutinCard";

export const SCRUTINS_SEMAINE: ScrutinResume[] = [
  {
    id: "4821",
    date: "12/11",
    type: "Vote solennel",
    titre: "Budget 2027 : vote sur l'ensemble du projet de loi de finances",
    resultat: "adopte",
    decompte: { pour: 312, contre: 221, abstention: 18 },
    enBref: "Le budget est adopté avec le soutien de la majorité et d'une partie du centre.",
  },
  {
    id: "4815",
    date: "10/11",
    type: "Amendement",
    titre: "Taxe sur les billets d'avion pour les vols intérieurs",
    resultat: "rejete",
    decompte: { pour: 187, contre: 241, abstention: 9 },
    enBref: "L'amendement écologiste est rejeté de 54 voix.",
  },
  {
    id: "4809",
    date: "07/11",
    type: "Motion de censure",
    titre: "Motion de censure déposée contre le gouvernement",
    resultat: "rejete",
    decompte: { pour: 238, contre: 0, abstention: 0 },
    enBref: "Il manquait 51 voix pour atteindre la majorité absolue de 289.",
    seuil: { voix: 289, libelle: "majorité absolue" },
    base: 577,
  },
  {
    id: "4802",
    date: "05/11",
    type: "Article",
    titre: "Article 3 : revalorisation des petites retraites agricoles",
    resultat: "adopte",
    decompte: { pour: 401, contre: 64, abstention: 47 },
    enBref: "Large adoption, au-delà des clivages habituels.",
  },
];

/**
 * Upcoming agenda. `vote`: the step is a vote of the Assemblée (the moment
 * that decides), as opposed to a debate or a committee review.
 */
export interface AgendaItem {
  jour: string;
  date: string;
  mois: string;
  titre: string;
  etape: string;
  vote: boolean;
  theme: string;
}

export const AGENDA: AgendaItem[] = [
  { jour: "Mar.", date: "02", mois: "déc.", titre: "Projet de loi sur la sécurité sociale", etape: "Discussion en séance publique", vote: false, theme: "Santé" },
  { jour: "Mer.", date: "03", mois: "déc.", titre: "Proposition de loi sur le logement étudiant", etape: "Vote solennel sur l'ensemble", vote: true, theme: "Logement" },
  { jour: "Jeu.", date: "04", mois: "déc.", titre: "Projet de loi d'orientation agricole", etape: "Examen en commission", vote: false, theme: "Agriculture" },
];

export const THEMES = [
  "Économie", "Santé", "Environnement", "Éducation", "Travail",
  "Logement", "Sécurité", "Agriculture", "Numérique", "Institutions",
];
