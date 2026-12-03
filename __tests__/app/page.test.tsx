import { render, screen } from "@testing-library/react";
import Home from "@/app/page";

// WebGL / 3D: not available in jsdom
jest.mock("@/components/reactbits/DomeGallery", () => function DomeMock() {
  return <div data-testid="dome" />;
});

describe("Home", () => {
  it("affiche le titre principal", () => {
    render(<Home />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Comprendre ce que décident vos élus. En toute clarté." }),
    ).toBeInTheDocument();
  });

  it("propose de trouver son député", () => {
    render(<Home />);
    expect(screen.getByLabelText("Trouver mon député")).toHaveAttribute("name", "q");
    expect(screen.getByRole("button", { name: "Voir mon député" })).toBeInTheDocument();
  });

  it("affiche les sections du wireframe", () => {
    render(<Home />);
    for (const name of [/Cette semaine à l.Assemblée/, "Bientôt au vote", "Explorer par thème"]) {
      expect(screen.getByRole("heading", { level: 2, name })).toBeInTheDocument();
    }
    expect(screen.getByRole("link", { name: "Créer mon compte" })).toHaveAttribute("href", "/inscription");
  });
});
