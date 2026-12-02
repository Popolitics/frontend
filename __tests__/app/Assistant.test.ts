/**
 * @jest-environment node
 */
import { contexte, relances, SYSTEME } from "@/lib/assistant";
import { ELUS } from "@/lib/elus";
import { SCRUTINS_INDEX } from "@/lib/scrutins";
import { POST } from "@/app/api/assistant/route";

const req = (body: unknown) =>
  new Request("http://localhost/api/assistant", { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json" } });

describe("Assistant: official data chosen by code", () => {
  it("gives the viewed ballot, with its sources", () => {
    const s = SCRUTINS_INDEX.find((x) => x.type === "SPS")!;
    const { donnees, sources, titrePage } = contexte({ type: "scrutin", id: String(s.numero) }, "Qui a voté pour ?");
    expect(titrePage).toBe(s.titreCourt);
    expect(donnees).toContain(`Scrutin n° ${s.numero}`);
    expect(donnees).toContain("Par groupe");
    expect(sources[0]).toEqual({ label: `Scrutin n° ${s.numero}`, href: `/scrutins/${s.numero}` });
  });

  it("finds the MPs named in the question, or by postal code", () => {
    const e = ELUS.find((x) => x.nom.split(" ").length === 2 && x.nomTri.length >= 6)!;
    expect(contexte({ type: "autre" }, `Comment vote ${e.nom} ?`).donnees).toContain(`Député(e) : ${e.nom}`);
    const cp = ELUS.find((x) => x.codesPostaux.length)!.codesPostaux[0];
    expect(contexte({ type: "autre" }, `Mon code postal est ${cp}`).sources.some((s) => s.href.startsWith("/deputes/"))).toBe(true);
  });

  it("never gives voting advice (system prompt) and suggests follow-ups by page", () => {
    expect(SYSTEME).toMatch(/jamais de conseil de vote/);
    expect(relances("scrutin")).toHaveLength(3);
  });
});

describe("POST /api/assistant (Mistral via Ollama by default)", () => {
  const fetchOrig = global.fetch;
  afterEach(() => {
    global.fetch = fetchOrig;
  });
  const lire = async (r: Response) => (await r.text()).trim().split("\n").map((l) => JSON.parse(l));

  it("rejects an invalid conversation", async () => {
    expect((await POST(req({ messages: [] }))).status).toBe(400);
    expect((await POST(req({ messages: [{ role: "assistant", content: "x" }] }))).status).toBe(400);
  });

  it("streams the sources, then Mistral's answer, then follow-ups", async () => {
    const corps = ['{"message":{"content":"Adopté "},"done":false}', '{"message":{"content":"par 362 voix."},"done":true}'].join("\n");
    const appel = jest.fn().mockResolvedValue(new Response(corps, { status: 200 }));
    global.fetch = appel as unknown as typeof fetch;
    const s = SCRUTINS_INDEX[0];
    const evs = await lire(await POST(req({ messages: [{ role: "user", content: "Résultat ?" }], page: { type: "scrutin", id: String(s.numero) } })));
    expect(evs[0].type).toBe("sources");
    expect(evs.filter((e) => e.type === "texte").map((e) => e.texte).join("")).toBe("Adopté par 362 voix.");
    expect(evs[evs.length - 1]).toEqual({ type: "fin", relances: relances("scrutin") });
    // the official data travels with the question, after the system prompt
    const envoye = JSON.parse(appel.mock.calls[0][1].body);
    expect(envoye.model).toBe("mistral");
    expect(envoye.messages[0]).toEqual({ role: "system", content: SYSTEME });
    expect(envoye.messages[1].content).toContain(`Scrutin n° ${s.numero}`);
  });

  it("says when the AI is offline, without inventing an answer", async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error("ECONNREFUSED")) as unknown as typeof fetch;
    jest.spyOn(console, "error").mockImplementation(() => {});
    const evs = await lire(await POST(req({ messages: [{ role: "user", content: "Bonjour" }], page: { type: "autre" } })));
    expect(evs.map((e) => e.type)).toEqual(["sources", "erreur"]);
    expect(evs[1].code).toBe("hors-ligne");
  });
});
