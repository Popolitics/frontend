/**
 * TEMPORARY (front-end development only), NOT PLUGGED: stands in for
 * ia-service, which will serve the assistant. See design.md, « Données et
 * IA : solutions temporaires ».
 *
 * SERVER ONLY: the assistant's language model, on the team's stack
 * (Popolitics/ia-service): Mistral.
 * - default: Mistral 7B served locally by Ollama, as in ia-service/rag-an
 *   (free, no key; `ollama pull mistral`). Same settings as rag-an:
 *   8k context, temperature 0.1, answers capped at 1200 tokens (a 7B model
 *   can loop on the same line forever), model kept loaded 30 min.
 * - if MISTRAL_API_KEY is set: Mistral's hosted API (la Plateforme).
 * Both stream; `repondre` yields the answer's text chunks.
 */

export type MessageLLM = { role: "system" | "user" | "assistant"; content: string };

export class IAHorsLigne extends Error {}
export class IASurchargee extends Error {}

const OLLAMA_URL = process.env.ASSISTANT_OLLAMA_URL ?? "http://localhost:11434";
const OLLAMA_MODELE = process.env.ASSISTANT_OLLAMA_MODEL ?? "mistral";
const MISTRAL_MODELE = process.env.ASSISTANT_MISTRAL_MODEL ?? "mistral-small-latest";
const TEMPERATURE = 0.1;
const MAX_TOKENS = 1200;

export function fournisseur() {
  return process.env.MISTRAL_API_KEY ? `Mistral API (${MISTRAL_MODELE})` : `Ollama (${OLLAMA_MODELE})`;
}

async function* lignes(body: ReadableStream<Uint8Array>) {
  const dec = new TextDecoder();
  const lecteur = body.getReader();
  let tampon = "";
  for (;;) {
    const { done, value } = await lecteur.read();
    if (done) break;
    tampon += dec.decode(value, { stream: true });
    const parts = tampon.split("\n");
    tampon = parts.pop() ?? "";
    for (const p of parts) if (p.trim()) yield p;
  }
  if (tampon.trim()) yield tampon;
}

async function* ollama(messages: MessageLLM[]) {
  let res: Response;
  try {
    res = await fetch(`${OLLAMA_URL}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: OLLAMA_MODELE,
        messages,
        stream: true,
        keep_alive: "30m",
        options: { temperature: TEMPERATURE, num_ctx: 8192, num_predict: MAX_TOKENS },
      }),
    });
  } catch {
    throw new IAHorsLigne(`Ollama ne répond pas (${OLLAMA_URL})`);
  }
  if (res.status === 404) throw new IAHorsLigne(`modèle « ${OLLAMA_MODELE} » absent : ollama pull ${OLLAMA_MODELE}`);
  if (!res.ok || !res.body) throw new IAHorsLigne(`Ollama : HTTP ${res.status}`);
  for await (const l of lignes(res.body)) {
    const ev = JSON.parse(l) as { message?: { content?: string }; error?: string; done?: boolean };
    if (ev.error) throw new IAHorsLigne(ev.error);
    if (ev.message?.content) yield ev.message.content;
    if (ev.done) return;
  }
}

async function* mistral(messages: MessageLLM[]) {
  let res: Response;
  try {
    res = await fetch("https://api.mistral.ai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.MISTRAL_API_KEY}` },
      body: JSON.stringify({ model: MISTRAL_MODELE, messages, stream: true, temperature: TEMPERATURE, max_tokens: MAX_TOKENS }),
    });
  } catch {
    throw new IAHorsLigne("API Mistral injoignable");
  }
  if (res.status === 429) throw new IASurchargee("API Mistral : trop de requêtes");
  if (!res.ok || !res.body) throw new IAHorsLigne(`API Mistral : HTTP ${res.status}`);
  // server-sent events: "data: {json}" lines, then "data: [DONE]"
  for await (const l of lignes(res.body)) {
    if (!l.startsWith("data:")) continue;
    const data = l.slice(5).trim();
    if (data === "[DONE]") return;
    const ev = JSON.parse(data) as { choices?: { delta?: { content?: string } }[] };
    const t = ev.choices?.[0]?.delta?.content;
    if (t) yield t;
  }
}

export function repondre(messages: MessageLLM[]): AsyncGenerator<string> {
  return process.env.MISTRAL_API_KEY ? mistral(messages) : ollama(messages);
}
