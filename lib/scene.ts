/* Everything drawn on the home page's canvas: the blue ground and its grid, the circuit
   frame, the network, the loss curve, and the club name its points turn into. Every
   frame depends only on `t`. */

import { pixels } from "./pixels";

export const EPOCHS = 60;
const BLUE = "63,169,245";
const NAVY = "14,27,58";
const WHITE = "255,255,255";

export const clamp = (x: number) => Math.min(1, Math.max(0, x));
export const mix = (a: number, b: number, w: number) => a + (b - a) * w;
/** Eased 0 to 1 as `t` goes from `a` to `b`. */
export const span = (t: number, a: number, b: number) => {
  const x = clamp((t - a) / (b - a));
  return x * x * x * (x * (x * 6 - 15) + 10);
};
const rnd = (i: number) => {
  const s = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Scroll beats at which each part happens. */
export const BEATS = {
  load: [0.1, 2.5],
  wire: [3, 4.5],
  /** One forward pass and one backward pass: when each starts, and its time per layer. They
   *  keep step with the log beside them. */
  forward: [4.6, 0.4],
  backward: [6.7, 0.4],
  fall: [8.1, 8.9],
  train: [9.2, 10.95],
  gather: [12.3, 13.4],
  /** The name moves left; the terminal pops in as it lands. */
  settle: [14.25, 15.15],
  pop: [14.95, 15.65],
} as const;
export const END = 16.25;

type Box = { x: number; y: number; w: number; h: number };
export type Layout = {
  W: number;
  H: number;
  small: boolean;
  net: Box;
  plot: Box;
  /** Family of the numbers on the axes. */
  font: string;
  /** The pixel name in the middle: left edge of each line, top, and size of a square. */
  centre: { x: number[]; y: number; unit: number };
  /** The same beside or above the terminal, with both lines starting from `x`. */
  left: { x: number; y: number; unit: number };
};

const NAME = ["CYNAPTICS", "CLUB"];
const font = (family: string, size: number) => `700 ${size}px ${family}`;

/** Every square of the pixel name, across both centred lines from left to right. Each
 *  one is also a point of the loss curve before. */
const words = NAME.map((w) => pixels(w));
const squares = words.flatMap(({ width, squares }, word) => squares.map((p) => ({ word, x: p.x, y: p.y, across: p.x - width / 2 }))).sort((a, b) => a.across - b.across);
const COUNT = squares.length;
/** The pixel name, in squares: the width of each line, and two lines of five with a gap of two. */
export const WORD_W = words.map((w) => w.width);
export const WORD_H = 12;
const LINE = 7;

const LAYERS = [4, 6, 6, 3];
const nodes = LAYERS.flatMap((n, l) => Array.from({ length: n }, (_, i) => ({ l, x: l / 3, y: 0.5 + (i - (n - 1) / 2) / 5 })));
/** How strongly each neuron fires for the sample; a ReLU leaves some of them silent. */
const FIRING = [0.9, 0.35, 0.7, 0.5, 0.75, 0, 0.95, 0.45, 0.6, 0.2, 0.4, 0.85, 0, 0.7, 0.3, 0.55, 0.38, 0.33, 0.29];
const OUTPUTS = [0.38, 0.33, 0.29];
/** `w` is the size of the weight, `sent` how much of the signal it carries, `d` its change in training. */
const links = nodes.flatMap((a, i) =>
  nodes.flatMap((b, j) => {
    if (b.l !== a.l + 1) return [];
    const w = 0.12 + 0.88 * rnd(i * 23 + j * 7) ** 1.8;
    return [{ a: i, b: j, l: a.l, w, sent: FIRING[i] * w, d: rnd(i * 5 + j * 31) - 0.4 }];
  }),
);
/** Points of the curve that start out as the network's nodes, in left to right order. */
const nodeOf = new Map(nodes.map((_, i) => [Math.round(((i + 0.5) / nodes.length) * (COUNT - 1)), i]));

/** The loss falls in straight runs with sharp corners, as logged training loss does: clear
 *  steps up and down that shrink as it settles. Corners sit on every fifth point of the curve. */
const RUNS = (COUNT - 1) / 5;
const logged = (n: number) => {
  const u = Math.min(1, n / RUNS);
  // Mostly up and down in turn, by very different amounts; now and then twice the same way.
  const jump = (n % 2 ? 1 : -1) * (rnd(n + 3) > 0.82 ? -0.4 : 0.35 + 0.95 * rnd(n + 40));
  return 0.06 + 0.915 * Math.exp(-3.9 * u) + 0.1 * jump * (0.28 + 0.72 * Math.exp(-2.1 * u)) * Math.min(1, u * 14, (1 - u) * 14);
};
const lossAt = (u: number) => {
  const n = Math.min(Math.floor(u * RUNS + 1e-9), Math.ceil(RUNS) - 1);
  return mix(logged(n), logged(n + 1), (u * RUNS - n) / (Math.min(RUNS, n + 1) - n));
};
const trained = (t: number) => clamp((t - BEATS.train[0]) / (BEATS.train[1] - BEATS.train[0]));
export function training(t: number) {
  return stateAt(trained(t));
}
/** The epoch and loss when the curve is drawn a fraction `u` of its length. */
export function stateAt(u: number) {
  return { epoch: Math.max(1, Math.round(u * EPOCHS)), loss: lossAt(u) };
}
export const loaded = (t: number) => clamp((t - BEATS.load[0]) / (BEATS.load[1] - BEATS.load[0]));

export function drawScene(ctx: CanvasRenderingContext2D, density: number, t: number, L: Layout) {
  const { W, H, small, centre, left } = L;
  ctx.setTransform(density, 0, 0, density, 0, 0);
  ctx.lineCap = ctx.lineJoin = "round";
  const line = (x1: number, y1: number, x2: number, y2: number, color: string, alpha: number, width: number) => {
    if (alpha <= 0.004) return;
    ctx.strokeStyle = `rgba(${color},${alpha})`;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };
  const dot = (x: number, y: number, r: number, color: string, alpha: number) => {
    if (alpha <= 0.004 || r <= 0) return;
    ctx.fillStyle = `rgba(${color},${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fill();
  };

  // 1. The ground and its grid.
  const cell = small ? 48 : 70;
  ctx.fillStyle = `rgb(${BLUE})`;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = `rgba(${NAVY},0.075)`;
  for (let x = cell; x < W; x += cell) ctx.fillRect(x, 0, 1, H);
  for (let y = cell; y < H; y += cell) ctx.fillRect(0, y, W, 1);

  // 2. The circuit frame, which draws itself on and off again.
  const framed = t < 5 ? 1 - span(t, 2.35, 2.85) : span(t, 12.55, 13.35) * (1 - span(t, 14.1, 14.5));
  if (framed > 0) {
    const x = small ? 14 : W * 0.0227;
    const y = small ? 16 : 22;
    const b = H - (small ? 88 : 22);
    // Four strokes, each starting from a corner and running to the middle.
    for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const px = (v: number) => (sx > 0 ? v : W - v);
      const edge = sy > 0 ? y : b;
      // The lower edge stays straight where its dip would run into the buttons.
      const drop = small ? 18 : sy < 0 && W < 1500 ? 0 : 44;
      const middle = (y + b) / 2;
      const path = [[x, middle], [x, edge], [W * 0.314, edge], [W * 0.347, edge + drop * sy], [W / 2, edge + drop * sy]];
      const length = Math.abs(middle - edge) + W * 0.314 - x + Math.hypot(W * 0.033, drop) + W * 0.153 + 1;
      ctx.strokeStyle = `rgb(${NAVY})`;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([length * framed, length * 1.2]);
      ctx.beginPath();
      path.forEach(([vx, vy], i) => (i ? ctx.lineTo(px(vx), vy) : ctx.moveTo(px(vx), vy)));
      ctx.stroke();
      ctx.setLineDash([]);
      dot(px(x), edge, 5 * span(framed, 0.2, 0.6), NAVY, 1);
      // Leads from the frame to the name, only around the name itself.
      if (t > 5 && !small) {
        const from = edge + drop * sy;
        const to = sy > 0 ? Math.max(from + 16, L.centre.y - 100) : Math.min(from - 16, L.centre.y + WORD_H * L.centre.unit + 150);
        line(W / 2, from, W / 2, mix(from, to, framed), NAVY, 0.55, 1);
        dot(W / 2, mix(from, to, framed), 4.5 * framed, NAVY, 1);
        const side = L.centre.x[0] - 34;
        if (side > x + 30) {
          line(px(x), middle, px(mix(x, side, framed)), middle, NAVY, 0.55, 1);
          dot(px(mix(x, side, framed)), middle, 4.5 * framed, NAVY, 1);
        }
      }
    }
  }

  if (t < BEATS.wire[0]) return;

  // 3. The network wires up. One sample goes forward, layer by layer, along links as strong as
  // their weights; then its gradient comes back and the weights change.
  const wire = clamp((t - BEATS.wire[0]) / (BEATS.wire[1] - BEATS.wire[0]));
  /** Layers the sample has crossed, and layers the gradient has come back through. */
  const ahead = clamp((t - BEATS.forward[0]) / (3 * BEATS.forward[1])) * 3;
  const back = clamp((t - BEATS.backward[0]) / (3 * BEATS.backward[1])) * 3;
  const fall = span(t, ...BEATS.fall);
  const at = nodes.map((n) => ({ x: L.net.x + n.x * L.net.w, y: L.net.y + n.y * L.net.h }));
  const wired = 1 - span(t, BEATS.fall[0], BEATS.fall[0] + 0.3);
  if (wired > 0) {
    /** The part of a link from `u` to `v`. Links leave and arrive level, in one smooth curve. */
    const trace = (a: number, b: number, u: number, v: number, color: string, alpha: number, width: number) => {
      if (alpha <= 0.004 || v <= u) return;
      ctx.strokeStyle = `rgba(${color},${alpha})`;
      ctx.lineWidth = width;
      ctx.beginPath();
      const steps = Math.max(2, Math.ceil((v - u) * 18));
      for (let i = 0; i <= steps; i++) {
        const q = mix(u, v, i / steps);
        ctx.lineTo(mix(at[a].x, at[b].x, q), mix(at[a].y, at[b].y, q * q * (3 - 2 * q)));
      }
      ctx.stroke();
    };
    const thin = small ? 0.7 : 1;
    for (const { a, b, l, w, d } of links) {
      const learned = span(back, 2 - l, 3 - l);
      const weight = clamp(w + 0.45 * d * learned);
      trace(a, b, 0, span(wire, 0.08 + l * 0.26, 0.42 + l * 0.26), NAVY, (0.1 + 0.42 * weight) * wired, (0.6 + 1.7 * weight) * thin);
    }
    // The signal: one front crossing all links of a layer together, and its trail fading behind.
    for (const { a, b, l, sent, w } of links) {
      const f = clamp(ahead - l);
      const front = f * f * (3 - 2 * f);
      const trail = f < 1 ? 1 : 1 - span(ahead, l + 1, l + 1.9);
      if (f > 0) trace(a, b, 0, front, WHITE, 0.95 * sent * trail * wired, (0.8 + 2.4 * sent) * thin);
      const g = clamp(back - (2 - l));
      if (g > 0 && g < 1) {
        const v = 1 - g * g * (3 - 2 * g);
        trace(a, b, v, Math.min(1, v + 0.3), WHITE, (0.3 + 0.7 * w) * Math.min(1, 6 * g, 6 * (1 - g)) * wired, (1 + 1.8 * w) * thin);
      }
    }
    // What each layer is, and what comes out.
    const size = small ? 11 : 14;
    ctx.textAlign = "center";
    ["x", "h1", "h2", "p"].forEach((name, l) => {
      ctx.font = font(L.font, size);
      ctx.fillStyle = `rgba(${NAVY},${0.8 * wired * span(wire, 0.08 + l * 0.22, 0.3 + l * 0.22)})`;
      ctx.fillText(name, L.net.x + (l / 3) * L.net.w, L.net.y + L.net.h + (small ? 34 : 50));
    });
    ctx.textAlign = "left";
    const out = span(t, 5.75, 6.15);
    if (out > 0) {
      ctx.fillStyle = `rgba(${NAVY},${out * wired})`;
      OUTPUTS.forEach((p, i) => {
        const n = at[nodes.length - OUTPUTS.length + i];
        ctx.font = font(L.font, small ? 12 : 17);
        ctx.fillText((p * out).toFixed(2), n.x + (small ? 14 : 26), n.y + (small ? 4 : 6));
      });
    }
  }

  // 4. The loss curve.
  const P = L.plot;
  const curve = (i: number) => ({ x: P.x + (i / (COUNT - 1)) * P.w, y: P.y + P.h * (1 - lossAt(i / (COUNT - 1))) });
  const plot = span(t, BEATS.fall[1] - 0.35, BEATS.fall[1]) * (1 - span(t, BEATS.gather[0] - 0.05, BEATS.gather[0] + 0.3));
  if (plot > 0) {
    ctx.fillStyle = `rgba(${NAVY},${0.75 * plot})`;
    ctx.font = font(L.font, small ? 10 : 12).replace("700", "500");
    for (let i = 0; i <= 4; i++) {
      const [x, y] = [P.x + (P.w * i) / 4, P.y + (P.h * i) / 4];
      if (i < 4) line(P.x, y, P.x + P.w, y, NAVY, 0.14 * plot, 1);
      ctx.textAlign = "right";
      ctx.fillText((1 - i / 4).toFixed(2), P.x - 10, y + 4);
      ctx.textAlign = i === 4 ? "right" : i ? "center" : "left";
      ctx.fillText(String((EPOCHS * i) / 4), x, P.y + P.h + 20);
    }
    ctx.textAlign = "left";
    line(P.x, P.y, P.x, P.y + P.h, NAVY, plot, 1.4);
    line(P.x, P.y + P.h, P.x + P.w, P.y + P.h, NAVY, plot, 1.4);
    const head = trained(t) * (COUNT - 1);
    const n = Math.min(Math.floor(head), COUNT - 2);
    const a = curve(n);
    const b = curve(n + 1);
    const tip = { x: mix(a.x, b.x, head - n), y: mix(a.y, b.y, head - n) };
    const path = new Path2D();
    for (let i = 0; i <= n; i++) {
      const p = curve(i);
      if (i) path.lineTo(p.x, p.y);
      else path.moveTo(p.x, p.y);
    }
    path.lineTo(tip.x, tip.y);
    ctx.strokeStyle = `rgba(${NAVY},${plot})`;
    ctx.lineWidth = small ? 2 : 2.8;
    ctx.lineJoin = "miter";
    ctx.stroke(path);
    ctx.lineJoin = "round";
    path.lineTo(tip.x, P.y + P.h);
    path.lineTo(P.x, P.y + P.h);
    ctx.fillStyle = `rgba(${NAVY},${0.09 * plot})`;
    ctx.fill(path);
    // The newest stretch glows white behind the point, and every printed epoch leaves a mark.
    for (let i = Math.max(0, n - 16); i <= n; i++) {
      const p = curve(i);
      const q = i === n ? tip : curve(i + 1);
      line(p.x, p.y, q.x, q.y, WHITE, plot * (1 - (n - i) / 17), small ? 2.5 : 4);
    }
    for (const u of [0.25, 0.5, 0.75]) {
      const seen = span(trained(t), u, u + 0.03) * plot;
      const [x, y] = [P.x + u * P.w, P.y + P.h * (1 - lossAt(u))];
      dot(x, y, (small ? 5 : 7) * seen, NAVY, plot);
      dot(x, y, (small ? 2.5 : 3.5) * seen, WHITE, plot);
    }
    ctx.setLineDash([4, 6]);
    line(tip.x, P.y, tip.x, P.y + P.h, NAVY, 0.45 * plot, 1);
    ctx.setLineDash([]);
    dot(tip.x, tip.y, 8.5, NAVY, plot);
    dot(tip.x, tip.y, 6, WHITE, plot);
    // The current loss rides above the point, and stays inside the plot at the end.
    ctx.font = font(L.font, small ? 22 : 34);
    const value = training(t).loss.toFixed(3);
    ctx.fillStyle = `rgba(${NAVY},${plot})`;
    // At the start it moves aside, clear of the title above the plot.
    const low = P.y + (small ? 30 : 46);
    const wide = ctx.measureText(value).width;
    // Above the highest point of the curve beneath it.
    const start = Math.min(tip.x + 16, P.x + P.w - wide);
    let peak = tip.y;
    for (let i = Math.max(0, Math.floor(((start - 6 - P.x) / P.w) * (COUNT - 1))); i < COUNT && curve(i).x < start + wide + 6; i++) peak = Math.min(peak, curve(i).y);
    const high = peak - (small ? 12 : 16);
    const aside = clamp((low - high) / 50) * (small ? 14 : 34);
    ctx.fillText(value, Math.min(tip.x + 16 + aside, P.x + P.w - wide), Math.max(low, high));
  }

  // 5. One set of squares: network nodes, then points of the curve, then the pixels of
  // the name, which stay as they are while it moves left.
  const settle = span(t, ...BEATS.settle);
  const unit = mix(centre.unit, left.unit, settle);
  const top = mix(centre.y, left.y, settle);
  const lineX = centre.x.map((x) => mix(x, left.x, settle));

  squares.forEach((p, i) => {
    const k = i / (COUNT - 1);
    const c = curve(i);
    const from = nodeOf.get(i);
    let { x, y } = c;
    let lit = 0;
    let half = small ? 1.6 : 2.4;
    let round = 1;
    // The path ahead is never shown; behind it, the points hide under the line until they leave
    // for the name.
    let alpha = 0.6 * fall * (k <= trained(t) ? 1 - plot : 0);
    if (from !== undefined) {
      const born = nodes[from].l * 0.24;
      x = mix(at[from].x, c.x, fall);
      y = mix(at[from].y, c.y, fall);
      half = mix((small ? 8 : 13) * span(wire, born, born + 0.2), half, fall);
      alpha = mix(1, alpha, fall);
      // The neuron fills with white as far as it fires, once the sample has reached it.
      lit = FIRING[from] * (nodes[from].l ? span(ahead, nodes[from].l - 0.12, Math.min(3, nodes[from].l + 0.3)) : span(t, BEATS.forward[0] - 0.35, BEATS.forward[0])) * (1 - fall);
    }
    const start = BEATS.gather[0] + k * 0.45;
    const go = span(t, start, start + BEATS.gather[1] - BEATS.gather[0] - 0.45);
    if (go > 0) {
      const wx = lineX[p.word] + (p.x + 0.5) * unit;
      const wy = top + (p.word * LINE + p.y + 0.5) * unit;
      // Each square arcs over to its place rather than sliding straight there.
      x = mix(x, wx, go);
      y = mix(y, wy, go) - Math.sin(Math.PI * go) * H * 0.07 * (rnd(i + 9) - 0.2);
      half = mix(half, unit / 2 + 0.3, go);
      round = 1 - span(go, 0.35, 0.8);
      alpha = mix(alpha, 1, go);
    }
    if (alpha <= 0.004 || half <= 0) return;
    ctx.fillStyle = `rgba(${NAVY},${alpha})`;
    if (round <= 0) ctx.fillRect(x - half, y - half, half * 2, half * 2);
    else {
      ctx.beginPath();
      ctx.roundRect(x - half, y - half, half * 2, half * 2, half * round);
      ctx.fill();
      dot(x, y, half * 0.78 * Math.sqrt(lit), WHITE, 1);
    }
  });
}
