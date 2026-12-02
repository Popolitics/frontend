"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUp, ArrowUpRight, ThumbsDown, ThumbsUp, X } from "@phosphor-icons/react";
import GrainyBlur from "@/components/GrainyBlur";
import Morph from "@/components/Morph";
import { GRAIN } from "@/lib/paper";
import { relances as relancesPage } from "@/lib/relances";

/**
 * « Demander à POPolitics » (wireframe p.10): floating button on every page
 * that opens the AI assistant in a side panel. The page stays visible
 * behind. The answer streams from /api/assistant with its sources; the
 * conversation survives navigation (the component lives in the layout) and
 * knows which page is being viewed.
 *
 * It must read as AI at first glance: a living grainy orb as its presence
 * (breathing at rest, faster while it searches), an « IA » tag, and a
 * reminder to check the sources.
 */

type Source = { label: string; href: string; externe?: boolean };
type Msg =
  | { role: "user"; content: string }
  | { role: "assistant"; content: string; sources: Source[]; enCours: boolean; erreur?: string; avis?: "oui" | "non" };

const QUOTA = 10; // questions per day without an account (local counter)
const ERREURS: Record<string, string> = {
  "hors-ligne": "Le modèle d'IA (Mistral) ne répond pas sur ce serveur pour le moment. Réessayez plus tard.",
  surcharge: "Trop de questions en même temps. Réessayez dans un instant.",
  indisponible: "L'assistant ne répond pas pour le moment. Réessayez plus tard.",
  "requete-invalide": "Cette question n'a pas pu être envoyée.",
};

/** Page being viewed, from the URL (the server resolves the data). */
function pageDe(pathname: string): { type: "scrutin" | "depute" | "texte" | "autre"; id?: string } {
  const m = pathname.match(/^\/(scrutins|deputes|textes)\/([^/?#]+)/);
  if (!m) return { type: "autre" };
  return { type: m[1] === "scrutins" ? "scrutin" : m[1] === "deputes" ? "depute" : "texte", id: decodeURIComponent(m[2]) };
}

const jour = () => new Date().toISOString().slice(0, 10);
function quotaRestant(): number {
  try {
    const q = JSON.parse(localStorage.getItem("popo-assistant-quota") ?? "{}");
    return q.jour === jour() ? Math.max(0, QUOTA - q.n) : QUOTA;
  } catch {
    return QUOTA;
  }
}
function consommer(delta = 1) {
  try {
    const n = Math.max(0, QUOTA - quotaRestant() + delta);
    localStorage.setItem("popo-assistant-quota", JSON.stringify({ jour: jour(), n }));
  } catch {
    /* private mode: no counter */
  }
}

/** The assistant's "presence": a small breathing grainy orb. */
function Presence({ actif = false, size = 36 }: { actif?: boolean; size?: number }) {
  return (
    <span aria-hidden="true" className="relative inline-block shrink-0" style={{ width: size, height: size }}>
      <Morph
        name="orbe"
        color="#2238F0"
        duration={actif ? 2.4 : 9}
        className="absolute -inset-1"
        style={{ filter: "blur(3px)" }}
      />
      <Morph name="organique" color="#7FA6E0" opacity={0.85} duration={actif ? 1.8 : 7} className="absolute inset-[18%]" style={{ filter: "blur(2px)" }} />
      <Morph name="etoile" color="#FFFFFF" duration={12} className="absolute inset-[30%]" style={{ filter: "blur(0.4px)" }} />
      <span className="absolute -inset-1 rounded-full mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
    </span>
  );
}

/** Plain text → paragraphs and numbered lists (the model writes no markdown). */
function Texte({ texte }: { texte: string }) {
  const blocs = texte.trim().split(/\n{2,}/);
  return (
    <div className="space-y-2.5">
      {blocs.map((b, i) => {
        const lignes = b.split("\n");
        if (lignes.every((l) => /^\s*\d+[.)]\s/.test(l))) {
          return (
            <ol key={i} className="list-decimal space-y-1 pl-5 marker:font-mono marker:text-[12px] marker:text-fg-muted">
              {lignes.map((l, j) => (
                <li key={j}>{l.replace(/^\s*\d+[.)]\s/, "")}</li>
              ))}
            </ol>
          );
        }
        return <p key={i} className="whitespace-pre-line">{b}</p>;
      })}
    </div>
  );
}

export default function AskButton() {
  const pathname = usePathname() ?? "/";
  const [ouvert, setOuvert] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [saisie, setSaisie] = useState("");
  // suggestions: those of the page until the first answer, then the server's
  const [relancesServeur, setRelances] = useState<string[] | null>(null);
  const [restant, setRestant] = useState(QUOTA);
  const [titrePage, setTitrePage] = useState<string | null>(null);
  const boutonRef = useRef<HTMLButtonElement>(null);
  const champRef = useRef<HTMLTextAreaElement>(null);
  const filRef = useRef<HTMLDivElement>(null);
  const page = pageDe(pathname);
  const relances = relancesServeur ?? relancesPage(page.type);
  const enCours = msgs.some((m) => m.role === "assistant" && m.enCours);

  // "Vous consultez : …" from the page title (« X · POPolitics »)
  useEffect(() => {
    const t = setTimeout(() => setTitrePage(page.type === "autre" ? null : document.title.replace(/ · POPolitics$/, "")), 300);
    return () => clearTimeout(t);
  }, [pathname, page.type]);
  useEffect(() => {
    if (!ouvert) return;
    champRef.current?.focus();
    const onKey = (e: globalThis.KeyboardEvent) => e.key === "Escape" && fermer();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ouvert]); // eslint-disable-line react-hooks/exhaustive-deps
  // keep the latest message in view while it streams
  useEffect(() => {
    filRef.current?.scrollTo({ top: filRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs]);

  const fermer = useCallback(() => {
    setOuvert(false);
    boutonRef.current?.focus();
  }, []);

  const majDernier = (f: (m: Extract<Msg, { role: "assistant" }>) => Partial<Extract<Msg, { role: "assistant" }>>) =>
    setMsgs((cur) => {
      const copie = [...cur];
      const d = copie[copie.length - 1];
      if (d?.role === "assistant") copie[copie.length - 1] = { ...d, ...f(d) };
      return copie;
    });

  const envoyer = async (question: string) => {
    const q = question.trim();
    if (!q || enCours || restant <= 0) return;
    setSaisie("");
    consommer();
    setRestant(quotaRestant());
    const historique = [...msgs.filter((m) => !(m.role === "assistant" && m.erreur)), { role: "user" as const, content: q }];
    setMsgs([...msgs, { role: "user", content: q }, { role: "assistant", content: "", sources: [], enCours: true }]);
    let echec = false;

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          page,
          messages: historique.slice(-20).map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => ({}));
        echec = true;
        majDernier(() => ({ enCours: false, erreur: j.erreur ?? "indisponible" }));
        return;
      }
      const lecteur = res.body.getReader();
      const dec = new TextDecoder();
      let tampon = "";
      for (;;) {
        const { done, value } = await lecteur.read();
        if (done) break;
        tampon += dec.decode(value, { stream: true });
        const lignes = tampon.split("\n");
        tampon = lignes.pop() ?? "";
        for (const l of lignes) {
          if (!l.trim()) continue;
          const ev = JSON.parse(l);
          if (ev.type === "sources") majDernier(() => ({ sources: ev.sources }));
          else if (ev.type === "texte") majDernier((m) => ({ content: m.content + ev.texte }));
          else if (ev.type === "fin") setRelances(ev.relances);
          else if (ev.type === "erreur") {
            echec = true;
            majDernier(() => ({ erreur: ev.code }));
          }
        }
      }
    } catch {
      echec = true;
      majDernier(() => ({ erreur: "indisponible" }));
    } finally {
      majDernier(() => ({ enCours: false }));
      // a question that got no answer is not counted
      if (echec) {
        consommer(-1);
        setRestant(quotaRestant());
      }
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void envoyer(saisie);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void envoyer(saisie);
    }
  };

  return (
    <>
      {/* FLOATING BUTTON: just the assistant's presence (a small grainy
          orb); the label slides out on hover / focus */}
      <button
        ref={boutonRef}
        type="button"
        onClick={() => {
          setRestant(quotaRestant());
          setOuvert(true);
        }}
        aria-haspopup="dialog"
        aria-expanded={ouvert}
        aria-label="Demander à POPolitics, assistant IA"
        className={`group fixed right-4 bottom-4 z-30 flex items-center md:right-8 md:bottom-8 ${ouvert ? "pointer-events-none opacity-0" : ""} transition-opacity duration-300`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none mr-2 flex translate-x-2 items-center gap-1.5 border border-border bg-surface/95 px-2 py-1 font-mono text-[11px] whitespace-nowrap text-fg opacity-0 shadow-[0_6px_14px_-10px_rgba(17,44,92,.45)] backdrop-blur-sm transition-[opacity,transform] duration-300 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
        >
          Demander à POPolitics
          <span className="border border-brand px-1 text-[10px] leading-none text-brand">IA</span>
        </span>
        <span className="relative grid size-12 place-items-center transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:scale-110">
          <Presence size={40} />
        </span>
      </button>

      {/* PANEL */}
      {ouvert && (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            aria-label="Fermer l'assistant"
            tabIndex={-1}
            onClick={fermer}
            className="absolute inset-0 animate-[fadeIn_.3s_ease-out_both] bg-ink-950/15"
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="assistant-titre"
            className="absolute inset-y-0 right-0 flex w-full animate-[panneauIn_.45s_cubic-bezier(.2,.8,.2,1)_both] flex-col border-l border-ink-950 bg-surface shadow-[-24px_0_60px_-30px_rgba(17,44,92,.45)] sm:w-[460px] motion-reduce:animate-none"
          >
            {/* HEADER: grainy aura behind the presence */}
            <header className="relative overflow-hidden border-b border-border px-5 pt-5 pb-4">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-28 -left-28 aspect-square w-[260px] opacity-45"
                style={{
                  maskImage: "radial-gradient(closest-side, #000 30%, transparent)",
                  WebkitMaskImage: "radial-gradient(closest-side, #000 30%, transparent)",
                }}
              >
                <GrainyBlur variant="orbe-bleu" className="h-full w-full" />
              </div>
              <div className="relative flex items-start gap-3">
                <Presence actif={enCours} size={40} />
                <div className="min-w-0 flex-1">
                  <h2 id="assistant-titre" className="flex items-center gap-2 font-serif text-[26px] leading-none text-brand">
                    Assistant POPolitics
                    <span className="border border-brand px-1 py-px font-mono text-[10px] leading-none tracking-[0.08em] text-brand">IA</span>
                  </h2>
                  <p className="mt-1.5 text-[13px] leading-snug text-fg-muted">
                    Répond uniquement à partir des données officielles de l&apos;Assemblée, avec ses sources. Ne donne pas de conseil de vote.
                  </p>
                </div>
                <button type="button" onClick={fermer} className="-mt-1 -mr-1 p-1.5 text-fg hover:bg-bg-subtle" aria-label="Fermer">
                  <X size={20} />
                </button>
              </div>
              {titrePage && (
                <p className="relative mt-3 inline-flex max-w-full items-center gap-1.5 border border-border bg-surface/80 px-2 py-1 font-mono text-[11px] text-fg-muted">
                  <span className="shrink-0">Vous consultez :</span>
                  <span className="truncate text-fg">{titrePage}</span>
                </p>
              )}
            </header>

            {/* THREAD */}
            <div ref={filRef} className="flex-1 space-y-5 overflow-y-auto px-5 py-5" aria-live="polite">
              {msgs.length === 0 && (
                <div className="flex gap-3">
                  <Presence size={26} />
                  <div className="text-[15px] leading-relaxed text-fg">
                    <p>
                      Bonjour ! Posez-moi une question sur un vote, un texte ou un député. Je cherche la réponse dans les données de
                      l&apos;Assemblée et je vous montre d&apos;où elle vient.
                    </p>
                  </div>
                </div>
              )}

              {msgs.map((m, i) =>
                m.role === "user" ? (
                  <p key={i} className="ml-auto w-fit max-w-[85%] animate-[rowIn_.3s_ease-out_both] bg-ink-950 px-4 py-2.5 text-[15px] leading-snug text-bg">
                    {m.content}
                  </p>
                ) : (
                  <div key={i} className="flex animate-[rowIn_.35s_ease-out_both] gap-3">
                    <Presence actif={m.enCours} size={26} />
                    <div className="min-w-0 flex-1 text-[15px] leading-relaxed text-fg">
                      {m.erreur ? (
                        <p className="border-l-2 border-deco pl-3 text-fg-muted">{ERREURS[m.erreur] ?? ERREURS.indisponible}</p>
                      ) : m.content ? (
                        <Texte texte={m.content} />
                      ) : (
                        <p className="font-mono text-[12px] text-fg-muted">
                          Je cherche dans les données officielles{" "}
                          <span className="inline-block w-5 animate-pulse">…</span>
                        </p>
                      )}
                      {!m.erreur && !m.enCours && m.content && (
                        <>
                          {m.sources.length > 0 && (
                            <div className="mt-3 flex flex-wrap items-center gap-1.5">
                              <span className="font-mono text-[11px] text-fg-muted">Sources :</span>
                              {m.sources.map((s) =>
                                s.externe ? (
                                  <a
                                    key={s.href}
                                    href={s.href}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 border border-border px-2 py-0.5 text-[12px] text-brand hover:border-brand"
                                  >
                                    {s.label} <ArrowUpRight size={12} aria-hidden="true" />
                                    <span className="sr-only">(nouvel onglet)</span>
                                  </a>
                                ) : (
                                  <Link key={s.href} href={s.href} className="border border-border px-2 py-0.5 text-[12px] text-brand hover:border-brand">
                                    {s.label}
                                  </Link>
                                ),
                              )}
                            </div>
                          )}
                          <div className="mt-2 flex items-center gap-1">
                            {(["oui", "non"] as const).map((a) => (
                              <button
                                key={a}
                                type="button"
                                aria-label={a === "oui" ? "Réponse utile" : "Réponse pas utile"}
                                aria-pressed={m.avis === a}
                                onClick={() =>
                                  setMsgs((cur) => cur.map((x, j) => (j === i && x.role === "assistant" ? { ...x, avis: a } : x)))
                                }
                                className={`border p-1.5 transition-colors ${m.avis === a ? "border-brand bg-brand text-fg-inverse" : "border-border text-fg-muted hover:text-brand"}`}
                              >
                                {a === "oui" ? <ThumbsUp size={14} /> : <ThumbsDown size={14} />}
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ),
              )}

              {!enCours && (
                <div className="pt-1">
                  <p className="font-mono text-[11px] tracking-[0.06em] text-fg-muted uppercase">Suggestions</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {relances.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => void envoyer(r)}
                        disabled={restant <= 0}
                        className="border border-border px-2.5 py-1 text-left text-[13px] text-fg transition-colors hover:border-brand hover:text-brand disabled:opacity-40"
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* INPUT */}
            <form onSubmit={onSubmit} className="border-t border-border px-5 pt-4 pb-4">
              <div className="flex items-end gap-2">
                <label className="flex-1">
                  <span className="sr-only">Votre question</span>
                  <textarea
                    ref={champRef}
                    rows={1}
                    value={saisie}
                    maxLength={2000}
                    onChange={(e) => setSaisie(e.target.value)}
                    onKeyDown={onKeyDown}
                    disabled={restant <= 0}
                    placeholder="Posez une question sur un texte, un élu, un vote…"
                    className="field-sizing-content max-h-32 min-h-11 w-full resize-none border-0 border-b-2 border-ink-950 bg-transparent px-0 py-2.5 text-[15px] text-fg outline-none placeholder:text-fg-muted/70 focus-visible:border-deco"
                  />
                </label>
                <button
                  type="submit"
                  disabled={!saisie.trim() || enCours || restant <= 0}
                  aria-label="Envoyer"
                  className="group relative size-11 shrink-0 overflow-hidden text-fg-inverse disabled:opacity-40"
                >
                  <span aria-hidden="true" className="absolute inset-0 transition-transform duration-500 group-enabled:group-hover:scale-125">
                    <GrainyBlur variant="bleu-bouton" fit="stretch" className="h-full w-full" />
                  </span>
                  <ArrowUp size={20} className="relative mx-auto" />
                </button>
              </div>
              <p className="mt-2 font-mono text-[11px] leading-relaxed text-fg-muted">
                {restant > 0 ? `${restant} question${restant > 1 ? "s" : ""} restante${restant > 1 ? "s" : ""} aujourd'hui` : "Plus de questions aujourd'hui"} ·{" "}
                <Link href="/inscription" className="text-brand underline decoration-sand-400 underline-offset-2 hover:decoration-deco">
                  créez un compte
                </Link>{" "}
                pour en avoir plus. L&apos;IA peut se tromper : vérifiez avec les sources.
              </p>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
