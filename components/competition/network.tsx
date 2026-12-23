"use client";

import { useEffect, useRef } from "react";

/* A small feed-forward network on the terminal's black: signals travel layer to layer in the
   club's blue, the neurons they reach light up and the output settles on one node. Hover a
   neuron to see its connections, click one to fire a signal from it. */
const LAYERS = [4, 6, 6, 6, 3];
const W = 560, H = 280, PAD_X = 36, PAD_Y = 28, HOP = 420, EVERY = 1600;
const BLUE = [63, 169, 245], NODE = [22, 22, 24], LINE = [42, 42, 45], WHITE = [245, 245, 246];
type C = number[];
const mix = (a: C, b: C, f: number) => a.map((v, i) => Math.round(v + (b[i] - v) * f));
const rgb = (c: C, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const gap = Math.min(40, (H - 2 * PAD_Y) / (Math.max(...LAYERS) - 1));
const nodes = LAYERS.map((n, l) => {
  const x = PAD_X + (l * (W - 2 * PAD_X)) / (LAYERS.length - 1);
  return Array.from({ length: n }, (_, i) => ({ x, y: H / 2 + (i - (n - 1) / 2) * gap }));
});
function rng(seed: number) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
function pick(seed: number, fromLayer = 0, fromNode?: number) {
  const r = rng(seed * 9301 + 17);
  return LAYERS.map((n, l) => {
    if (l < fromLayer) return [];
    if (l === fromLayer && fromNode != null) return [fromNode];
    if (l === LAYERS.length - 1) return [Math.floor(r() * n)];
    const k = l === 0 ? 2 : 2 + Math.floor(r() * 2), s = new Set<number>();
    while (s.size < k) s.add(Math.floor(r() * n));
    return [...s];
  });
}
type Wave = { start: number; from: number; hit: boolean[]; active: number[][] };

export function Network() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!, ctx = c.getContext("2d")!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const act = LAYERS.map((n) => Array<number>(n).fill(0));
    let waves: Wave[] = [], next = 0, count = 0, frame = 0, last = performance.now(), visible = true, scale = 1;
    let hover: [number, number] | null = null;
    const spawn = (now: number, from = 0, node?: number) => waves.push({ start: now, from, hit: LAYERS.map(() => false), active: pick(++count, from, node) });
    function size() {
      const dpr = Math.min(2, devicePixelRatio || 1);
      scale = c.clientWidth / W;
      c.width = Math.round(c.clientWidth * dpr);
      c.height = Math.round(((c.clientWidth * H) / W) * dpr);
      ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
      if (reduced.matches) still(); else draw(performance.now());
    }
    function draw(now: number) {
      ctx.clearRect(0, 0, W, H);
      ctx.lineWidth = 1; ctx.strokeStyle = rgb(LINE); ctx.beginPath();
      for (let l = 0; l < LAYERS.length - 1; l++) for (const a of nodes[l]) for (const b of nodes[l + 1]) { ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
      ctx.stroke();
      if (hover) {
        const [l, i] = hover, p = nodes[l][i];
        ctx.strokeStyle = rgb(BLUE, 0.5); ctx.lineWidth = 1.25; ctx.beginPath();
        for (const n of nodes[l - 1] || []) { ctx.moveTo(n.x, n.y); ctx.lineTo(p.x, p.y); }
        for (const n of nodes[l + 1] || []) { ctx.moveTo(p.x, p.y); ctx.lineTo(n.x, n.y); }
        ctx.stroke();
      }
      for (const w of waves) for (let l = w.from; l < LAYERS.length - 1; l++) {
        const f = (now - w.start - (l - w.from) * HOP) / HOP;
        if (f <= 0 || f >= 1) continue;
        const e = ease(f);
        for (const a of w.active[l]) for (const b of w.active[l + 1]) {
          const A = nodes[l][a], B = nodes[l + 1][b], px = A.x + (B.x - A.x) * e, py = A.y + (B.y - A.y) * e;
          const g = ctx.createLinearGradient(A.x, A.y, px, py); g.addColorStop(0, rgb(BLUE, 0)); g.addColorStop(1, rgb(BLUE, 0.8));
          ctx.strokeStyle = g; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(px, py); ctx.stroke();
          ctx.fillStyle = rgb(WHITE); ctx.beginPath(); ctx.arc(px, py, 2.2, 0, Math.PI * 2); ctx.fill();
        }
      }
      nodes.forEach((layer, l) => layer.forEach((p, i) => {
        const a = act[l][i], out = l === LAYERS.length - 1, on = hover && hover[0] === l && hover[1] === i;
        if (a > 0.02) { ctx.fillStyle = rgb(BLUE, 0.2 * a); ctx.beginPath(); ctx.arc(p.x, p.y, 6 + 10 * a, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = rgb(out && a > 0.5 ? mix(BLUE, WHITE, (a - 0.5) * 2) : mix(NODE, BLUE, Math.max(a, on ? 0.6 : 0)));
        ctx.strokeStyle = rgb(a > 0.3 || on ? BLUE : [70, 70, 76]); ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(p.x, p.y, out ? 7 : 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }));
    }
    function step(now: number) {
      const dt = Math.min(64, now - last); last = now;
      if (now >= next) { spawn(now); next = now + EVERY; }
      for (const w of waves) for (let l = w.from; l < LAYERS.length; l++) if (!w.hit[l] && now >= w.start + (l - w.from) * HOP) { w.hit[l] = true; for (const i of w.active[l]) act[l][i] = 1; }
      waves = waves.filter((w) => now < w.start + (LAYERS.length - w.from + 1) * HOP);
      const k = Math.exp(-dt / 560);
      act.forEach((layer, l) => layer.forEach((v, i) => { layer[i] = v * (l === LAYERS.length - 1 ? Math.exp(-dt / 900) : k); }));
      draw(now);
    }
    function still() { act.forEach((a) => a.fill(0)); pick(3).forEach((ids, l) => ids.forEach((i) => (act[l][i] = l < 3 ? 0.9 : 1))); waves = []; draw(0); }
    const tick = (now: number) => { step(now); frame = requestAnimationFrame(tick); };
    function run() {
      cancelAnimationFrame(frame);
      if (reduced.matches) return still();
      if (visible && !document.hidden) { last = performance.now(); frame = requestAnimationFrame(tick); }
    }
    function find(e: PointerEvent | MouseEvent): [number, number] | null {
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / scale, y = (e.clientY - r.top) / scale;
      let best: [number, number] | null = null, d = 18 * 18;
      nodes.forEach((layer, l) => layer.forEach((p, i) => { const q = (p.x - x) ** 2 + (p.y - y) ** 2; if (q < d) { d = q; best = [l, i]; } }));
      return best;
    }
    const move = (e: PointerEvent) => { hover = find(e); if (reduced.matches) draw(0); };
    const leave = () => { hover = null; if (reduced.matches) draw(0); };
    const click = (e: MouseEvent) => { const h = find(e); if (!h || reduced.matches) return; act[h[0]][h[1]] = 1; spawn(performance.now(), h[0], h[1]); next = performance.now() + EVERY; };
    c.addEventListener("pointermove", move); c.addEventListener("pointerleave", leave); c.addEventListener("click", click);
    const ro = new ResizeObserver(size), io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); });
    ro.observe(c); io.observe(c); document.addEventListener("visibilitychange", run); reduced.addEventListener("change", run);
    return () => {
      ro.disconnect(); io.disconnect(); cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", run); reduced.removeEventListener("change", run);
      c.removeEventListener("pointermove", move); c.removeEventListener("pointerleave", leave); c.removeEventListener("click", click);
    };
  }, []);
  return (
    <>
      <canvas ref={ref} className="ind-canvas" role="img" aria-label="A neural network. Signals pass from layer to layer and light up the neurons they reach" />
      <div className="ind-layers" aria-hidden="true">{["input", "hidden", "hidden", "hidden", "output"].map((s, i) => <span key={i}>{s}</span>)}</div>
    </>
  );
}

/** The site's terminal window: black, with the three lights and a centred title. */
export function Terminal({ title, children, footer, className = "" }: { title: string; children: React.ReactNode; footer?: React.ReactNode; className?: string }) {
  return (
    <div className={`terminal ind-term ${className}`}>
      <div className="terminal-bar"><div><i /><i /><i /></div><span>{title}</span></div>
      <div className="ind-term-body">{children}</div>
      {footer && <div className="ind-term-foot">{footer}</div>}
    </div>
  );
}

/** A command typed out, then the cursor blinks after it. Typed again whenever it is shown. */
export function Typed({ children }: { children: string }) {
  return (
    <p className="ind-prompt" aria-label={children}>
      <b aria-hidden="true">❯</b> <span className="ind-typed" style={{ "--n": children.length } as React.CSSProperties} aria-hidden="true">{children}</span>
      <i className="ind-cursor" aria-hidden="true" />
    </p>
  );
}
