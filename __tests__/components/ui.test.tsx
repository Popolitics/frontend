import { render, screen } from "@testing-library/react";
import { PositionBadge, ResultatBadge } from "@/components/ui/Badge";
import VoteBar from "@/components/ui/VoteBar";
import ScrutinCard from "@/components/ScrutinCard";
import GrainyBlur from "@/components/GrainyBlur";

describe("Composants UI", () => {
  it("PositionBadge affiche toujours un libellé (pas la couleur seule)", () => {
    render(<PositionBadge position="contre" />);
    expect(screen.getByText("Contre")).toBeInTheDocument();
  });

  it("ResultatBadge affiche le résultat", () => {
    render(<ResultatBadge resultat="adopte" />);
    expect(screen.getByText("Adopté")).toBeInTheDocument();
  });

  it("VoteBar écrit le décompte en toutes lettres", () => {
    render(<VoteBar decompte={{ pour: 10, contre: 5, abstention: 1 }} />);
    expect(screen.getByText("10 pour · 5 contre · 1 abstention")).toBeInTheDocument();
  });

  it("ScrutinCard renvoie vers la fiche du scrutin", () => {
    render(
      <ScrutinCard
        scrutin={{
          id: "42",
          date: "01/01",
          type: "Vote solennel",
          titre: "Titre test",
          resultat: "rejete",
          decompte: { pour: 1, contre: 2, abstention: 0 },
          enBref: "Résumé",
        }}
      />,
    );
    expect(screen.getByRole("link", { name: "Titre test" })).toHaveAttribute("href", "/scrutins/42");
    expect(screen.getByText("Rejeté")).toBeInTheDocument();
  });

  it("GrainyBlur est décoratif", () => {
    const { container } = render(<GrainyBlur variant="orbe-rouge" />);
    expect(container.firstChild).toHaveAttribute("aria-hidden", "true");
  });
});
