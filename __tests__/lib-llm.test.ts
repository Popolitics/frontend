/**
 * @jest-environment node
 */
import { fournisseur, IAHorsLigne, IASurchargee, repondre } from "@/lib/llm";

/** A streamed HTTP response made of text lines. */
const flux = (lignes: string[], status = 200) =>
  new Response(
    new ReadableStream({
      start(c) {
        const enc = new TextEncoder();
        for (const l of lignes) c.enqueue(enc.encode(l));
        c.close();
      },
    }),
    { status },
  );

const tout = async (g: AsyncGenerator<string>) => {
  const out: string[] = [];
  for await (const t of g) out.push(t);
  return out.join("");
};
const messages = [{ role: "user" as const, content: "Bonjour" }];

beforeEach(() => {
  global.fetch = jest.fn();
  delete process.env.MISTRAL_API_KEY;
});

describe("llm: Ollama (default)", () => {
  it("streams the answer chunks until done", async () => {
    (global.fetch as jest.Mock).mockResolvedValue(
      flux(['{"message":{"content":"Bon"}}\n{"message":{"content":"jour"}}\n', '{"done":true}\n{"message":{"content":"ignoré"}}']),
    );
    expect(fournisseur()).toMatch(/^Ollama/);
    expect(await tout(repondre(messages))).toBe("Bonjour");
    expect((global.fetch as jest.Mock).mock.calls[0][0]).toMatch(/\/api\/chat$/);
  });

  it("is offline when unreachable, without the model, on HTTP errors and on stream errors", async () => {
    (global.fetch as jest.Mock)
      .mockRejectedValueOnce(new Error("ECONNREFUSED"))
      .mockResolvedValueOnce(flux([], 404))
      .mockResolvedValueOnce(flux([], 500))
      .mockResolvedValueOnce(flux(['{"error":"plantage"}']));
    for (const msg of [/ne répond pas/, /ollama pull/, /HTTP 500/, /plantage/]) {
      const err = await tout(repondre(messages)).catch((e) => e);
      expect(err).toBeInstanceOf(IAHorsLigne);
      expect(err.message).toMatch(msg);
    }
  });
});

describe("llm: Mistral API (with a key)", () => {
  beforeEach(() => {
    process.env.MISTRAL_API_KEY = "test";
  });

  it("reads server-sent events until [DONE]", async () => {
    (global.fetch as jest.Mock).mockResolvedValue(
      flux([': keep-alive\n', 'data: {"choices":[{"delta":{"content":"Salut"}}]}\n', 'data: {"choices":[{"delta":{}}]}\n', "data: [DONE]\n"]),
    );
    expect(fournisseur()).toMatch(/^Mistral API/);
    expect(await tout(repondre(messages))).toBe("Salut");
    expect((global.fetch as jest.Mock).mock.calls[0][1].headers.Authorization).toBe("Bearer test");
  });

  it("is overloaded on 429, offline otherwise", async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(flux([], 429))
      .mockResolvedValueOnce(flux([], 503))
      .mockRejectedValueOnce(new Error("réseau"));
    await expect(tout(repondre(messages))).rejects.toBeInstanceOf(IASurchargee);
    await expect(tout(repondre(messages))).rejects.toThrow(/HTTP 503/);
    await expect(tout(repondre(messages))).rejects.toThrow(/injoignable/);
  });
});
