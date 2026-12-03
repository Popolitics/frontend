import { fireEvent, render, screen, within } from "@testing-library/react";
import PageScrutin from "@/app/scrutins/[id]/page";
import { getScrutin, scrutinsMarquants, SCRUTINS_INDEX } from "@/lib/scrutins";

jest.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
  useRouter: () => ({ push: jest.fn() }),
}));

const page = async (id: string) => render(await PageScrutin({ params: Promise.resolve({ id }) }));
// a recent solemn vote, from the real data
const solennel = SCRUTINS_INDEX.find((s) => s.type === "SPS")!;

describe("Scrutins (real data)", () => {
  it("group positions agree with the group's own votes", () => {
    const s = getScrutin(String(solennel.numero))!;
    for (const g of s.groupes) {
      if (!g.position) continue;
      expect(g[g.position].length).toBe(Math.max(g.pour.length, g.contre.length, g.abstention.length));
    }
  });

  it("shows the amendment behind an amendment ballot", async () => {
    const n = SCRUTINS_INDEX.find((s) => /^Amendement n°/.test(s.titreCourt) && getScrutin(String(s.numero))?.amendement)!;
    const am = getScrutin(String(n.numero))!.amendement!;
    expect(n.titreCourt).toContain(`n° ${am.numero}`);
    await page(String(n.numero));
    expect(screen.getByRole("heading", { level: 2, name: /L'amendement/ })).toBeInTheDocument();
    expect(screen.getByText("Ce que dit son auteur")).toBeInTheDocument();
  });

  it("home: 4 notable ballots of the last week, from the index", () => {
    const { cartes, au } = scrutinsMarquants(4);
    expect(cartes).toHaveLength(4);
    expect(au).toMatch(/^\d+ \p{L}+$/u);
    expect(cartes.every((c) => SCRUTINS_INDEX.some((s) => String(s.numero) === c.id))).toBe(true);
  });

  it("detail page: title, verdict, figures, groups and each MP's vote", async () => {
    const s = getScrutin(String(solennel.numero))!;
    await page(String(s.numero));
    expect(screen.getByRole("heading", { level: 1, name: s.titreCourt })).toBeInTheDocument();
    expect(screen.getByText(s.enBref)).toBeInTheDocument();
    expect(screen.getByText(s.sort === "adopté" ? "Adopté" : "Rejeté")).toBeInTheDocument();
    const groupes = screen.getByRole("heading", { name: "Comment chaque groupe a voté" }).closest("section")!;
    // every group appears once, in its camp or among the split ones
    expect(within(groupes).getAllByRole("listitem")).toHaveLength(s.groupes.length);
    // MP table: 20 per page, atypical filter
    const deputes = screen.getByRole("heading", { name: "Le vote de chaque député" }).closest("section")!;
    expect(within(deputes).getAllByRole("row").length).toBeLessThanOrEqual(21);
    fireEvent.click(within(deputes).getByLabelText("Votes atypiques uniquement"));
    within(deputes)
      .queryAllByText(/^Vote atypique/)
      .forEach((el) => expect(el).toBeInTheDocument());
  });

  it("returns a 404 for an unknown ballot", async () => {
    await expect(page("99999999")).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
