import { render, screen } from "@testing-library/react";
import FicheDepute from "@/app/deputes/[id]/page";
import { ELUS } from "@/lib/elus";
import { FICHES_IDS, getFiche } from "@/lib/fiches";

jest.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

const page = async (id: string) => render(await FicheDepute({ params: Promise.resolve({ id }) }));

describe("Fiche député (real data)", () => {
  it("has a detail page for every MP", () => {
    expect(FICHES_IDS).toHaveLength(ELUS.length);
  });

  it("shows identity, « En bref » from the indicators and the latest votes", async () => {
    const e = ELUS.find((x) => x.participation !== null && x.parti)!;
    await page(e.id);
    expect(screen.getByRole("heading", { level: 1, name: e.nom })).toBeInTheDocument();
    expect(screen.getByText(new RegExp(`a participé à ${e.participation} % des scrutins`))).toBeInTheDocument();
    expect(screen.getByRole("img", { name: `Parti : ${e.parti!.nom}` })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Ses derniers votes" })).toBeInTheDocument();
  });

  it("counts the amendments filed and lists the latest adopted ones", async () => {
    const id = FICHES_IDS.find((k) => getFiche(k)!.amendements.adoptes > 0)!;
    const a = getFiche(id)!.amendements;
    expect(a.adoptes).toBeLessThanOrEqual(a.deposes);
    await page(id);
    expect(screen.getByText("Amendements déposés")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Ses derniers amendements adoptés" })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Texte officiel/ })).toHaveLength(a.derniersAdoptes.length);
  });

  it("returns a 404 for an unknown MP", async () => {
    await expect(page("personne-inconnue")).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
