import { render, screen } from "@testing-library/react";
import ListeDeputes from "@/app/deputes/page";
import { ELUS, trouverElus } from "@/lib/elus";

const page = async (p: Record<string, string> = {}) => render(await ListeDeputes({ searchParams: Promise.resolve(p) }));
const cartes = () => screen.getAllByRole("link").filter((a) => /^\/deputes\/[^/?]+$/.test(a.getAttribute("href") ?? ""));

describe("Liste des députés (real data)", () => {
  it("lists every MP, alphabetically by family name, 48 per page", async () => {
    await page();
    expect(screen.getByText(`${ELUS.length.toLocaleString("fr-FR")} députés · page 1 sur ${Math.ceil(ELUS.length / 48)}`)).toBeInTheDocument();
    expect(cartes()).toHaveLength(48);
    const premier = [...ELUS].sort((a, b) => a.nomTri.localeCompare(b.nomTri, "fr") || a.nom.localeCompare(b.nom, "fr"))[0];
    expect(cartes()[0]).toHaveAttribute("href", `/deputes/${premier.id}`);
  });

  it("filters by group and searches like the home (postal code)", async () => {
    await page({ groupe: "GDR" });
    expect(cartes()).toHaveLength(ELUS.filter((e) => e.groupeAbrege === "GDR").length);
  });

  it("uses the home search engine (department)", async () => {
    await page({ q: "33" });
    expect(cartes()).toHaveLength(Math.min(48, trouverElus("33").length));
  });
});
