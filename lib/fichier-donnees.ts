/**
 * SERVER ONLY: path of a large generated data file (lib/data/<nom>), read
 * from disk at runtime rather than imported, so that it stays out of the
 * bundles. The server may run from the app folder or from the repo root
 * (`next dev frontend`): look in both.
 */
import fs from "node:fs";
import path from "node:path";

export function fichierDonnees(nom: string): string {
  const candidats = [path.join(process.cwd(), "lib", "data", nom), path.join(process.cwd(), "frontend", "lib", "data", nom)];
  return candidats.find((f) => fs.existsSync(f)) ?? candidats[0];
}
