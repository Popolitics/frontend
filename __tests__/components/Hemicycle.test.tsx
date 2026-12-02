import { act, fireEvent, render, screen } from "@testing-library/react";
import Hemicycle from "@/components/Hemicycle";
import { ELUS } from "@/lib/elus";

const push = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

// jsdom has no SVG geometry: the pointer lands on the seat at (x, y) in seat units
let cible = { x: -1, y: 0 };
class FauxPoint {
  matrixTransform() {
    return cible;
  }
}
Object.assign(globalThis, { DOMPoint: FauxPoint });
(SVGElement.prototype as unknown as SVGGraphicsElement).getScreenCTM = function () {
  return { inverse: () => ({}) } as unknown as DOMMatrix;
};

const uids = ELUS.slice(0, 300).map((e) => Number(e.uid.replace("PA", "")));
const survoler = (svg: Element) =>
  act(() => {
    fireEvent.pointerMove(svg, { clientX: 100, clientY: 100 });
  });

beforeEach(() => {
  push.mockClear();
  cible = { x: -1, y: 0 };
});

describe("Hemicycle", () => {
  it("draws 577 seats, the empty ones as absents", () => {
    const { container } = render(<Hemicycle pour={200} contre={100} abstention={20} nonVotants={10} />);
    const sieges = container.querySelectorAll("circle.siege");
    expect(sieges).toHaveLength(577);
    expect(sieges[0]).toHaveAttribute("fill", "var(--color-vote-pour)");
    expect(sieges[576]).toHaveAttribute("fill", "var(--color-sand-200)");
  });

  it("pops the hovered MP's card with how they voted, and opens their page on click", () => {
    const { container } = render(
      <Hemicycle pour={200} contre={100} abstention={0} nonVotants={0} sieges={uids} atypiques={uids} />,
    );
    const svg = container.querySelector("svg")!;
    survoler(svg);
    expect(screen.getByText(/A voté pour/)).toBeInTheDocument();
    expect(screen.getByText(/contre son groupe/)).toBeInTheDocument();
    fireEvent.click(svg);
    // the card and the link are those of the MP sitting there
    const id = push.mock.calls[0][0].replace("/deputes/", "");
    const e = ELUS.find((x) => x.id === id)!;
    expect(screen.getAllByText(e.nom).length).toBeGreaterThan(0);

    // pointer far from any seat: the card goes away
    cible = { x: 0, y: -5 };
    survoler(svg);
    expect(screen.queryByText(/A voté pour/)).not.toBeInTheDocument();
  });

  it("shows no card over a seat without a known MP", () => {
    const { container } = render(<Hemicycle pour={0} contre={300} abstention={0} nonVotants={0} sieges={[]} />);
    survoler(container.querySelector("svg")!);
    expect(screen.queryByText(/A voté/)).not.toBeInTheDocument();
  });
});
