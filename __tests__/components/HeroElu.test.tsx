import { fireEvent, render, screen } from "@testing-library/react";
import HeroElu from "@/components/HeroElu";
import { ELUS, trouverElu, trouverElus } from "@/lib/elus";

// Dome mock: one button per tile, wired to onSelect like a real tile click.
jest.mock("@/components/reactbits/DomeGallery", () =>
  function DomeMock({ images, onSelect }: { images: { src: string; alt: string }[]; onSelect?: (src: string, tile: HTMLElement) => void }) {
    return (
      <div data-testid="dome">
        {images.map((im, i) => (
          <button key={i} type="button" onClick={(e) => onSelect?.(im.src, e.currentTarget)}>
            Photo {im.alt}
          </button>
        ))}
      </div>
    );
  },
);

// Real data (lib/data/deputes.json): fixtures are derived from it so the
// tests survive a regeneration of the dataset.
const count = new Map<string, number>();
ELUS.forEach((e) => e.codesPostaux.forEach((cp) => count.set(cp, (count.get(cp) ?? 0) + 1)));
const cpWith = (n: number) => [...count].find(([, c]) => c === n)![0];
const unique = ELUS.find((e) => trouverElus(e.nom).length === 1)!;

describe("ELUS (open data)", () => {
  it("contains the sitting MPs with official photo and constituency", () => {
    expect(ELUS.length).toBeGreaterThan(550);
    for (const e of ELUS) {
      expect(e.photo).toMatch(/^https:\/\/www\.assemblee-nationale\.fr\/.+\.jpg$/);
      expect(e.circonscription).toMatch(/circ\.$/);
    }
    expect(new Set(ELUS.map((e) => e.id)).size).toBe(ELUS.length);
  });
});

describe("trouverElus", () => {
  it("finds by name, ignoring accents and case", () => {
    const e = ELUS.find((x) => /[éèëï]/.test(x.nom))!;
    const sansAccent = e.nom.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
    expect(trouverElus(sansAccent)).toContain(e);
    expect(trouverElu(unique.nom)?.id).toBe(unique.id);
  });
  it("returns nothing below 2 letters or without match", () => {
    expect(trouverElus("c")).toEqual([]);
    expect(trouverElus("zzzz")).toEqual([]);
  });
  it("returns every MP sharing a postal code", () => {
    const cp = cpWith(2);
    expect(trouverElus(cp)).toHaveLength(2);
    expect(trouverElus(cp).every((e) => e.codesPostaux.includes(cp))).toBe(true);
  });
  it("handles department, group abbreviation and 'tous'", () => {
    expect(trouverElus("75")).toHaveLength(ELUS.filter((e) => e.numDepartement === "75").length);
    expect(trouverElus("75").length).toBeGreaterThan(10);
    const rn = trouverElus("RN");
    expect(rn.length).toBeGreaterThan(50);
    expect(rn.every((e) => e.groupeAbrege === "RN")).toBe(true);
    expect(trouverElus("tous")).toHaveLength(ELUS.length);
  });

  it("finds a party's MPs by its full name or abbreviation", () => {
    const pcf = trouverElus("Parti communiste français");
    expect(pcf.length).toBeGreaterThan(5);
    expect(pcf.every((e) => e.parti?.abrege === "PCF")).toBe(true);
    expect(trouverElus("pcf")).toEqual(pcf);
  });
});

describe("HeroElu", () => {
  const type = (v: string) =>
    fireEvent.change(screen.getByLabelText("Trouver mon député"), { target: { value: v } });

  it("shows the dome, then the MP's card when their name is typed", () => {
    render(<HeroElu />);
    expect(screen.getByTestId("dome")).toBeInTheDocument();
    expect(screen.queryByRole("article", { name: /Fiche de/ })).not.toBeInTheDocument();

    type(unique.nom);

    const carte = screen.getByRole("article", { name: `Fiche de ${unique.nom}` });
    expect(carte).toHaveTextContent(unique.groupe);
    expect(carte).toHaveTextContent(`${unique.participation ?? "—"} %`);
    if (unique.parti) {
      expect(screen.getByRole("img", { name: `Parti : ${unique.parti.nom}` })).toBeInTheDocument();
    }
    expect(screen.getByRole("link", { name: /Voir sa fiche/ })).toHaveAttribute("href", `/deputes/${unique.id}`);
  });

  it("opens the MP's card when their photo is clicked in the dome", () => {
    render(<HeroElu />);
    const tile = screen.getAllByRole("button", { name: /^Photo (?!Parti)/ })[1];
    const nom = tile.textContent!.replace(/^Photo /, "");
    fireEvent.click(tile);
    expect(screen.getByRole("article", { name: `Fiche de ${nom}` })).toBeInTheDocument();
    expect(screen.getByLabelText("Trouver mon député")).toHaveValue(nom);
  });

  it("slips party logos into the dome; a click lists the party's MPs", () => {
    render(<HeroElu />);
    const logos = screen.getAllByRole("button", { name: /^Photo Parti : / });
    expect(logos.length).toBeGreaterThanOrEqual(10);
    const tile = logos.find((b) => b.textContent === "Photo Parti : Parti communiste français")!;
    fireEvent.click(tile);
    expect(screen.getByLabelText("Trouver mon député")).toHaveValue("Parti communiste français");
    expect(screen.getByText(/députés, affinez/)).toBeInTheDocument();
  });

  it("reports when nothing matches", () => {
    render(<HeroElu />);
    type("xyzw");
    expect(screen.getByText("Aucun élu trouvé pour l'instant.")).toBeInTheDocument();
  });

  it("shows one card per MP when a postal code covers several constituencies", () => {
    render(<HeroElu />);
    const cp = cpWith(2);
    type(cp);
    for (const e of trouverElus(cp)) {
      expect(screen.getByRole("article", { name: `Fiche de ${e.nom}` })).toBeInTheDocument();
    }
    expect(screen.getByText("2 députés · plusieurs circonscriptions")).toBeInTheDocument();
  });

  it("switches to a compact list beyond 3 results (department)", () => {
    render(<HeroElu />);
    type("75");
    const n = trouverElus("75").length;
    expect(screen.getByText(`${n} députés`)).toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
    const first = trouverElus("75")[0];
    expect(screen.getByRole("link", { name: new RegExp(first.nom) })).toHaveAttribute("href", `/deputes/${first.id}`);
  });

  it("opens the card in the panel when a list row is clicked", () => {
    render(<HeroElu />);
    type("75");
    const e = trouverElus("75")[2];
    fireEvent.click(screen.getByRole("link", { name: new RegExp(e.nom) }));
    expect(screen.getByRole("article", { name: `Fiche de ${e.nom}` })).toBeInTheDocument();
    expect(screen.getByLabelText("Trouver mon député")).toHaveValue(e.nom);
  });
});
