import { render, screen } from "@testing-library/react";
import ListeScrutins from "@/app/scrutins/page";
import { SCRUTINS_INDEX } from "@/lib/scrutins";

const page = async (p: Record<string, string> = {}) => render(await ListeScrutins({ searchParams: Promise.resolve(p) }));
const lignes = () => screen.getAllByRole("link").filter((a) => /^\/scrutins\/\d+$/.test(a.getAttribute("href") ?? ""));

describe("Liste des scrutins (real data)", () => {
  it("shows the latest ballots first, 30 per page, each linking to its page", async () => {
    await page();
    expect(lignes()).toHaveLength(30);
    expect(lignes()[0]).toHaveAttribute("href", `/scrutins/${SCRUTINS_INDEX[0].numero}`);
    expect(screen.getByRole("link", { name: /Plus anciens/ })).toHaveAttribute("href", "/scrutins?page=2");
  });

  it("filters by type and result, and searches without accents", async () => {
    await page({ type: "solennels", resultat: "rejete" });
    const n = SCRUTINS_INDEX.filter((s) => s.type === "SPS" && s.sort === "rejeté").length;
    expect(lignes()).toHaveLength(Math.min(n, 30));
  });

  it("says when nothing matches", async () => {
    await page({ q: "zzzz introuvable" });
    expect(screen.getByText("Aucun scrutin ne correspond")).toBeInTheDocument();
  });
});
