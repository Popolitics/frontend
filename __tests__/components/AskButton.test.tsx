import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { TextDecoder, TextEncoder } from "node:util";
import AskButton from "@/components/AskButton";

// jsdom lacks the streaming helpers used by the panel
Object.assign(globalThis, { TextEncoder, TextDecoder });

let chemin = "/";
jest.mock("next/navigation", () => ({ usePathname: () => chemin }));

/** A /api/assistant response streaming one JSON event per line. */
function flux(events: object[]) {
  const enc = new TextEncoder();
  const morceaux = events.map((e) => enc.encode(JSON.stringify(e) + "\n"));
  return {
    ok: true,
    body: {
      getReader: () => ({
        read: async () => (morceaux.length ? { done: false, value: morceaux.shift() } : { done: true, value: undefined }),
      }),
    },
  };
}

const ouvrir = () => fireEvent.click(screen.getByRole("button", { name: /Demander à POPolitics/ }));
const panneau = () => screen.getByRole("dialog");
const poser = (q: string) => {
  fireEvent.change(within(panneau()).getByRole("textbox", { name: "Votre question" }), { target: { value: q } });
  fireEvent.click(within(panneau()).getByRole("button", { name: "Envoyer" }));
};

beforeEach(() => {
  chemin = "/";
  localStorage.clear();
  global.fetch = jest.fn();
  Element.prototype.scrollTo = jest.fn();
});

describe("AskButton (assistant panel)", () => {
  it("opens with a greeting, the page's suggestions and the daily quota; Escape closes it", () => {
    render(<AskButton />);
    ouvrir();
    expect(within(panneau()).getByText(/Posez-moi une question/)).toBeInTheDocument();
    expect(within(panneau()).getByRole("button", { name: "C'est quoi une motion de censure ?" })).toBeInTheDocument();
    expect(within(panneau()).getByText(/10 questions restantes/)).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("streams the answer with its sources, lists, follow-ups and feedback", async () => {
    (global.fetch as jest.Mock).mockResolvedValue(
      flux([
        { type: "sources", sources: [{ label: "Scrutin n° 1", href: "/scrutins/1" }, { label: "Fiche officielle", href: "https://an.fr", externe: true }] },
        { type: "texte", texte: "Voici :\n\n1. Premier point\n2. Second point" },
        { type: "fin", relances: ["Et ensuite ?"] },
      ]),
    );
    render(<AskButton />);
    ouvrir();
    poser("Qui a voté ?");

    expect(await within(panneau()).findByText("Premier point")).toBeInTheDocument();
    expect(within(panneau()).getByText("Qui a voté ?")).toBeInTheDocument();
    expect(within(panneau()).getByRole("link", { name: "Scrutin n° 1" })).toHaveAttribute("href", "/scrutins/1");
    expect(within(panneau()).getByRole("link", { name: /Fiche officielle/ })).toHaveAttribute("target", "_blank");
    expect(within(panneau()).getByRole("button", { name: "Et ensuite ?" })).toBeInTheDocument();
    expect(within(panneau()).getByText(/9 questions restantes/)).toBeInTheDocument();

    const utile = within(panneau()).getByRole("button", { name: "Réponse utile" });
    fireEvent.click(utile);
    expect(utile).toHaveAttribute("aria-pressed", "true");

    // the question and the page are sent to the API
    const corps = JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body);
    expect(corps.messages.at(-1)).toEqual({ role: "user", content: "Qui a voté ?" });
    expect(corps.page).toEqual({ type: "autre" });
  });

  it("knows the page being viewed and starts from its suggestions", async () => {
    chemin = "/scrutins/9943";
    document.title = "Amendement n° 704 · POPolitics";
    (global.fetch as jest.Mock).mockResolvedValue(flux([{ type: "texte", texte: "Oui." }]));
    render(<AskButton />);
    ouvrir();
    expect(await within(panneau()).findByText("Amendement n° 704")).toBeInTheDocument();
    fireEvent.click(within(panneau()).getByRole("button", { name: "Quels groupes s'y sont opposés ?" }));
    await within(panneau()).findByText("Oui.");
    expect(JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body).page).toEqual({ type: "scrutin", id: "9943" });
  });

  it("says when the model is offline, and does not count the question", async () => {
    (global.fetch as jest.Mock).mockResolvedValue({ ok: false, body: null, json: async () => ({ erreur: "hors-ligne" }) });
    render(<AskButton />);
    ouvrir();
    poser("Bonjour ?");
    expect(await within(panneau()).findByText(/Mistral\) ne répond pas/)).toBeInTheDocument();
    await waitFor(() => expect(within(panneau()).getByText(/10 questions restantes/)).toBeInTheDocument());
  });

  it("shows a stream error and a network failure", async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(flux([{ type: "erreur", code: "surcharge" }]))
      .mockRejectedValueOnce(new Error("réseau"));
    render(<AskButton />);
    ouvrir();
    poser("Première ?");
    expect(await within(panneau()).findByText(/Trop de questions en même temps/)).toBeInTheDocument();
    poser("Deuxième ?");
    expect(await within(panneau()).findByText(/ne répond pas pour le moment/)).toBeInTheDocument();
  });

  it("sends with Enter, not with Shift+Enter", async () => {
    (global.fetch as jest.Mock).mockResolvedValue(flux([{ type: "texte", texte: "Réponse." }]));
    render(<AskButton />);
    ouvrir();
    const champ = within(panneau()).getByRole("textbox", { name: "Votre question" });
    fireEvent.change(champ, { target: { value: "Ma question" } });
    fireEvent.keyDown(champ, { key: "Enter", shiftKey: true });
    expect(global.fetch).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.keyDown(champ, { key: "Enter" });
    });
    expect(await within(panneau()).findByText("Réponse.")).toBeInTheDocument();
  });

  it("blocks questions once the daily quota is used", () => {
    localStorage.setItem("popo-assistant-quota", JSON.stringify({ jour: new Date().toISOString().slice(0, 10), n: 10 }));
    render(<AskButton />);
    ouvrir();
    expect(within(panneau()).getByText(/Plus de questions aujourd'hui/)).toBeInTheDocument();
    expect(within(panneau()).getByRole("textbox", { name: "Votre question" })).toBeDisabled();
    fireEvent.click(within(panneau()).getByRole("button", { name: "Fermer" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
