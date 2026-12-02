import { act, fireEvent, render, screen } from "@testing-library/react";
import RechercheLive from "@/components/RechercheLive";

const replace = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/scrutins",
  useSearchParams: () => new URLSearchParams("type=solennels&page=3"),
}));

describe("RechercheLive", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    replace.mockClear();
  });
  afterEach(() => jest.useRealTimers());

  it("filters as you type: rewrites ?q= after a short pause, keeps filters, resets the page", () => {
    render(<RechercheLive label="Rechercher un scrutin" placeholder="…" />);
    const champ = screen.getByRole("searchbox", { name: "Rechercher un scrutin" });
    fireEvent.change(champ, { target: { value: "log" } });
    fireEvent.change(champ, { target: { value: "logement" } });
    expect(replace).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(300));
    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith("/scrutins?type=solennels&q=logement", { scroll: false });
  });

  it("clears the search when the field is emptied", () => {
    render(<RechercheLive label="Rechercher" placeholder="…" />);
    const champ = screen.getByRole("searchbox");
    fireEvent.change(champ, { target: { value: "a" } });
    fireEvent.change(champ, { target: { value: "  " } });
    act(() => jest.advanceTimersByTime(300));
    expect(replace).toHaveBeenCalledWith("/scrutins?type=solennels", { scroll: false });
  });
});
