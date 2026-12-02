import { render, screen, within } from "@testing-library/react";
import ListeTextes from "@/app/textes/page";
import PageTexte from "@/app/textes/[ref]/page";
import { getTextes } from "@/lib/textes";
import { getAmendementsTexte } from "@/lib/amendements";

jest.mock("next/navigation", () => ({
  ...jest.requireActual("next/navigation"),
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), prefetch: jest.fn(), back: jest.fn() }),
  usePathname: () => "/textes",
  useSearchParams: () => new URLSearchParams(),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

const liste = async (p: Record<string, string> = {}) => render(await ListeTextes({ searchParams: Promise.resolve(p) }));
const fiche = async (ref: string) => render(await PageTexte({ params: Promise.resolve({ ref }) }));
const lignes = () => screen.getAllByRole("link").filter((a) => /^\/textes\/[A-Z0-9]+$/.test(a.getAttribute("href") ?? ""));

describe("Textes (real data)", () => {
  it("rebuilds bills from the ballots, each with its ballots", () => {
    const textes = getTextes();
    expect(textes.length).toBeGreaterThan(0);
    for (const t of textes) expect(t.scrutins.length).toBeGreaterThan(0);
  });

  it("lists the most recently voted bills first, 20 per page", async () => {
    await liste();
    const textes = getTextes();
    expect(lignes()).toHaveLength(Math.min(textes.length, 20));
    expect(lignes()[0]).toHaveAttribute("href", `/textes/${textes[0].ref}`);
  });

  it("filters by status and says when nothing matches", async () => {
    await liste({ statut: "en-cours" });
    const n = getTextes().filter((t) => t.statut === "en-cours").length;
    expect(lignes()).toHaveLength(Math.min(n, 20));
    screen.getAllByText("En discussion").forEach((el) => expect(el).toBeInTheDocument());
  });

  it("says when the search finds nothing", async () => {
    await liste({ q: "zzzz introuvable" });
    expect(screen.getByText("Aucun texte ne correspond")).toBeInTheDocument();
  });

  it("shows a bill: title, status, the vote on the whole text and every ballot", async () => {
    const t = getTextes().find((x) => x.ensemble)!;
    await fiche(t.ref);
    expect(screen.getByRole("heading", { level: 1, name: t.titre })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Voir le vote de chaque groupe/ })).toHaveAttribute(
      "href",
      `/scrutins/${t.ensemble!.numero}`,
    );
    // « Tous les scrutins »: every ballot once
    const section = screen.getByRole("heading", { level: 2, name: /Tous les scrutins/ }).closest("section")!;
    const scrutins = within(section)
      .getAllByRole("link")
      .filter((a) => /^\/scrutins\/\d+$/.test(a.getAttribute("href") ?? ""));
    expect(scrutins).toHaveLength(t.scrutins.length);
  });

  it("shows the bill's amendments: totals, groups and the adopted ones", async () => {
    const t = getTextes().find((x) => (getAmendementsTexte(x.ref)?.adoptes.length ?? 0) > 8)!;
    const a = getAmendementsTexte(t.ref)!;
    // the breakdown adds up, and so do the groups
    expect(Object.values(a.etats).reduce((n, v) => n + (v ?? 0), 0)).toBe(a.total);
    expect(a.groupes.reduce((n, g) => n + g.deposes, 0)).toBe(a.total);
    expect(a.adoptes).toHaveLength(a.etats.adopte ?? 0);
    await fiche(t.ref);
    expect(screen.getByRole("heading", { level: 2, name: /Les amendements/ })).toBeInTheDocument();
    // 8 adopted amendments by default, then a link to all of them
    expect(screen.getAllByRole("link", { name: /Texte officiel/ })).toHaveLength(8);
    expect(screen.getByRole("link", { name: /amendements adoptés →/ })).toHaveAttribute(
      "href",
      `/textes/${t.ref}?amendements=tous#amendements`,
    );
  });

  it("returns a 404 for an unknown bill", async () => {
    await expect(fiche("INCONNU")).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(fiche("../etc")).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
