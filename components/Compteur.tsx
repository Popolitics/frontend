"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Figure that counts up to its value when it scrolls into view (once).
 * Rendered with the final value on the server (no-JS, SEO, tests); the
 * count only plays in the browser, never with prefers-reduced-motion.
 */
const fmt = (n: number) => Math.round(n).toLocaleString("fr-FR");

export default function Compteur({ valeur, duree = 1100 }: { valeur: number; duree?: number }) {
  const [n, setN] = useState(valeur);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || valeur === 0) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    if (typeof IntersectionObserver === "undefined") return;
    let raf = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        const t0 = performance.now();
        const step = (t: number) => {
          const p = Math.min(1, (t - t0) / duree);
          // ease-out: fast start, gentle landing on the real value
          setN(valeur * (1 - Math.pow(1 - p, 3)));
          if (p < 1) raf = requestAnimationFrame(step);
        };
        setN(0);
        raf = requestAnimationFrame(step);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [valeur, duree]);

  return (
    <span ref={ref} className="tabular-nums">
      {fmt(n)}
    </span>
  );
}
