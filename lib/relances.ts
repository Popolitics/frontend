/**
 * Assistant follow-up suggestions, by page type (fixed list, no model call).
 * Shared by the panel (first suggestions) and /api/assistant (after each answer).
 */
export type TypePage = "scrutin" | "depute" | "texte" | "autre";

export function relances(type: TypePage): string[] {
  if (type === "scrutin") return ["Quels groupes s'y sont opposés ?", "Comment a voté mon député ?", "C'est quoi un vote solennel ?"];
  if (type === "depute") return ["Quels sont ses votes contre son groupe ?", "Que fait sa commission ?", "Comment est calculée la participation ?"];
  if (type === "texte") return ["Où en est ce texte ?", "Quels groupes s'y opposent ?", "C'est quoi une lecture ?"];
  return ["Comment a voté mon député ?", "Quels sont les derniers votes solennels ?", "C'est quoi une motion de censure ?"];
}
