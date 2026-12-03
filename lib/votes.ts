export type VotePosition = "pour" | "contre" | "abstention" | "non-votant";
export type ResultatScrutin = "adopte" | "rejete";

export interface Decompte {
  pour: number;
  contre: number;
  abstention: number;
  nonVotants?: number;
}

export const POSITION_LABEL: Record<VotePosition, string> = {
  pour: "Pour",
  contre: "Contre",
  abstention: "Abstention",
  "non-votant": "Non-votant",
};

/** Vote colours (design.md §2.4): colour-blind safe, never the brand red/blue. */
export const POSITION_BAR: Record<VotePosition, string> = {
  pour: "bg-vote-pour",
  contre: "bg-vote-contre",
  abstention: "bg-vote-abstention",
  "non-votant": "bg-vote-non-votant",
};

export const RESULTAT_LABEL: Record<ResultatScrutin, string> = {
  adopte: "Adopté",
  rejete: "Rejeté",
};
