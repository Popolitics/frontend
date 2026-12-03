import { fireEvent, render, screen } from "@testing-library/react";
import SearchToggle from "@/components/SearchToggle";

describe("SearchToggle", () => {
  it("is closed by default, opens on click and focuses the field", () => {
    render(<SearchToggle />);
    const toggle = screen.getByRole("button", { name: "Ouvrir la recherche" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(document.getElementById("nav-search")).toHaveFocus();
  });

  it("becomes a submit button once text is typed, and Escape closes it", () => {
    render(<SearchToggle />);
    fireEvent.click(screen.getByRole("button", { name: "Ouvrir la recherche" }));
    const input = document.getElementById("nav-search") as HTMLInputElement;

    fireEvent.change(input, { target: { value: "Camille" } });
    expect(screen.getByRole("button", { name: "Lancer la recherche" })).toHaveAttribute("type", "submit");

    fireEvent.keyDown(input, { key: "Escape" });
    expect(input.value).toBe("");
    expect(screen.getByRole("button", { name: "Ouvrir la recherche" })).toHaveAttribute("aria-expanded", "false");
  });
});
