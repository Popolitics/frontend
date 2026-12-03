import { contexte, relances, SYSTEME, type PageAssistant } from "@/lib/assistant";
import { IAHorsLigne, IASurchargee, repondre, type MessageLLM } from "@/lib/llm";

/**
 * POST /api/assistant (wireframe p.10): one Mistral call per question
 * (lib/llm.ts: Ollama in local by default, Mistral API with a key),
 * streamed back as NDJSON lines:
 *   {"type":"sources","sources":[…]}   first, before any text
 *   {"type":"texte","texte":"…"}       answer, as it is written
 *   {"type":"fin","relances":[…]}      suggestions for the next question
 *   {"type":"erreur","code":"…"}       AI offline / overloaded
 * The official data is chosen by lib/assistant.ts (page viewed + MPs and
 * ballots named in the question) and sent with the question; the model
 * has no tools and must not state anything outside it.
 */

export const runtime = "nodejs";

const MAX_MESSAGES = 20;
const MAX_CARACTERES = 2000;

type Message = { role: "user" | "assistant"; content: string };

function valide(body: unknown): { messages: Message[]; page: PageAssistant } | null {
  if (!body || typeof body !== "object") return null;
  const { messages, page } = body as { messages?: unknown; page?: unknown };
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_MESSAGES) return null;
  const ok = messages.every(
    (m) =>
      m &&
      (m.role === "user" || m.role === "assistant") &&
      typeof m.content === "string" &&
      m.content.trim().length > 0 &&
      m.content.length <= MAX_CARACTERES,
  );
  if (!ok || messages[messages.length - 1].role !== "user") return null;
  const p = (page ?? {}) as { type?: unknown; id?: unknown };
  const type = ["scrutin", "depute", "texte"].includes(p.type as string) ? (p.type as PageAssistant["type"]) : "autre";
  return { messages: messages as Message[], page: { type, id: typeof p.id === "string" ? p.id.slice(0, 64) : undefined } };
}

export async function POST(req: Request) {
  const entree = valide(await req.json().catch(() => null));
  if (!entree) return Response.json({ erreur: "requete-invalide" }, { status: 400 });

  const { messages, page } = entree;
  // retrieval on the user's recent messages (a postal code given in a
  // follow-up still finds the MP)
  const recentes = messages.filter((m) => m.role === "user").slice(-3).map((m) => m.content).join("\n");
  const { donnees, sources } = contexte(page, recentes);

  // the data goes with the LAST question only; earlier turns stay plain text
  const conversation: MessageLLM[] = [
    { role: "system", content: SYSTEME },
    ...messages.map((m, i) =>
      i === messages.length - 1 ? { role: "user" as const, content: `${donnees}\n\nQuestion : ${m.content}` } : m,
    ),
  ];

  const enc = new TextEncoder();
  const ligne = (o: unknown) => enc.encode(JSON.stringify(o) + "\n");

  const corps = new ReadableStream<Uint8Array>({
    async start(ctrl) {
      ctrl.enqueue(ligne({ type: "sources", sources }));
      try {
        for await (const texte of repondre(conversation)) ctrl.enqueue(ligne({ type: "texte", texte }));
        ctrl.enqueue(ligne({ type: "fin", relances: relances(page.type) }));
      } catch (e) {
        const code = e instanceof IASurchargee ? "surcharge" : e instanceof IAHorsLigne ? "hors-ligne" : "indisponible";
        console.error("[assistant]", e instanceof Error ? e.message : e);
        ctrl.enqueue(ligne({ type: "erreur", code }));
      } finally {
        ctrl.close();
      }
    },
  });

  return new Response(corps, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}
