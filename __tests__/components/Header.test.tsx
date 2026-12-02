import { render, screen } from "@testing-library/react";
import Header from "@/components/Header";

describe("Header", () => {
  it("affiche un lien vers l'accueil", () => {
    render(<Header />);
    expect(screen.getByRole("link", { name: /POPolitics/ })).toHaveAttribute("href", "/");
  });

  it("affiche les liens de navigation du wireframe", () => {
    render(<Header />);
    for (const [name, href] of [
      ["Scrutins", "/scrutins"],
      ["Députés", "/deputes"],
      ["Textes", "/textes"],
      ["Méthode", "/methode"],
    ]) {
      // desktop + mobile menu
      const links = screen.getAllByRole("link", { name });
      expect(links.length).toBeGreaterThan(0);
      links.forEach((l) => expect(l).toHaveAttribute("href", href));
    }
  });

  it("propose la recherche et l'accès à Mon espace", () => {
    render(<Header />);
    expect(screen.getAllByRole("searchbox").length).toBeGreaterThan(0);
    screen.getAllByRole("link", { name: "Mon espace" }).forEach((l) =>
      expect(l).toHaveAttribute("href", "/mon-espace"),
    );
  });
});
