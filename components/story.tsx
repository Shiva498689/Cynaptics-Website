"use client";

import { useEffect, useRef, useState } from "react";
import { BEATS, clamp, drawScene, END, EPOCHS, type Layout, loaded, mix, span, stateAt, training, WORD_H, WORD_W } from "@/lib/scene";
import { BrainMark } from "./brain-mark";
import { PixelName } from "./pixels";
import { Tour, type TourStop, useTour } from "./tour";

/** Seconds the whole shot takes when it scrolls itself. */
const AUTO = 30;

/* The home page opens as one pinned shot, measured in beats of scroll from 0 to END. */

/** Height of the title bar, which lies over the top of the stage. */
const HEADER = 73;

/** Width of the logo for its height. */
const LOGO = 1642 / 1300;

type Row = { prompt?: string; text: string; at: number; to?: number; big?: boolean };
/* One run of the club's own tool, from the first line to the last: set up the GPU and the
   data, build the network, measure how wrong it starts, train it, measure again, export it. The log is
   technical throughout and ends with a model that is ready to ship. The terminal at the end of the shot
   carries on with the same command. */
const SESSION: Row[] = [
  { prompt: "$ ", text: "cynaptics-cli init --device cuda", at: 0.12, to: 0.55 },
  { text: "[cuda] A100 80GB, cuda 12.8, bf16", at: 0.63 },
  { text: "[data] 48,000 train, 6,000 val", at: 0.8 },
  { text: "[data] batch 256, 8 workers, pinned", at: 0.97 },
  { text: "[init] kaiming normal, seed 42", at: 1.14 },
  { prompt: "$ ", text: "cynaptics-cli profile", at: 1.3, to: 1.6 },
  { text: "[step] fwd 0.21 ms, bwd 0.34 ms", at: 1.7 },
  { text: "[vram] 0.4 of 80 GB allocated", at: 1.88 },
  { text: "[init] all checks passed", at: 2.08 },
];

const LR = 3e-3;
/** A line of the training log; the learning rate follows a cosine down to zero. */
const epoch = (n: number): Row => ({
  text: `epoch ${n}/${EPOCHS}  loss ${stateAt(n / EPOCHS).loss.toFixed(3)}  lr ${((LR / 2) * (1 + Math.cos((Math.PI * n) / EPOCHS))).toExponential(2)}`,
  at: mix(...BEATS.train, n / EPOCHS),
});

/** The numbers hold together: a 4-6-6-3 network has 30 + 42 + 21 weights and biases, and
 *  -ln 0.38 and -ln 0.92 are the losses at the two ends of the curve. */
const SCENES: { from: number; until: number; rows: Row[] }[] = [
  {
    from: 2.85,
    until: 8,
    rows: [
      { prompt: "$ ", text: "cynaptics-cli build --layers 4,6,6,3", at: 2.95, to: 3.55 },
      { text: "Synapses online.", big: true, at: 3.7 },
      { text: "params = 30 + 42 + 21 = 93", at: 3.95 },
      { prompt: "$ ", text: "cynaptics-cli infer --sample 0", at: 4.3, to: 4.8 },
      { text: "h1 = relu(x @ W1 + b1)      [1, 6]", at: 5.0 },
      { text: "h2 = relu(h1 @ W2 + b2)     [1, 6]", at: 5.4 },
      { text: "p  = softmax(h2 @ W3 + b3)  [1, 3]", at: 5.8 },
      { text: "p  = [0.38, 0.33, 0.29]", at: 6.15 },
      { text: "cross-entropy = -ln(0.38) = 0.97", at: 6.5 },
      { text: "loss.backward()  grads W3, W2, W1", at: 6.75 },
    ],
  },
  {
    from: 8.45,
    until: 12.3,
    rows: [
      { prompt: "$ ", text: `cynaptics-cli train --epochs ${EPOCHS}`, at: 8.5, to: 8.85 },
      { text: "Loss descends.", big: true, at: 8.93 },
      { text: "adamw, lr 3e-3, cosine, clip 1.0", at: 9.08 },
      ...[15, 30, 45, 60].map(epoch),
      { prompt: "$ ", text: "cynaptics-cli infer --sample 0", at: 11.0, to: 11.15 },
      { text: "p  = [0.92, 0.05, 0.03]", at: 11.21 },
      { text: "cross-entropy = -ln(0.92) = 0.08", at: 11.3 },
      { text: "[export] model.onnx, parity check ok", at: 11.42 },
      { text: "Model ready to ship.", big: true, at: 11.55 },
    ],
  },
];
const LOGS = [SESSION, ...SCENES.map((s) => s.rows)];

/** 0 to 1 with a small overshoot. */
const pop = (t: number, a: number, b: number) => {
  const x = clamp((t - a) / (b - a)) - 1;
  return 1 + 2.2 * x * x * x + 1.2 * x * x;
};

function Log({ rows }: { rows: Row[] }) {
  return rows.map((r) => (
    <div key={r.at} data-el="row" className="session-row" data-big={r.big}>
      {r.prompt ? (
        <>
          <span className={r.prompt.startsWith(">") ? "-ml-[0.16em]" : undefined}>{r.prompt}</span>
          <span data-text />
          <span className="cursor" />
        </>
      ) : (
        <span data-output>{r.text}</span>
      )}
    </div>
  ));
}

export function Story({ stops }: { stops: TourStop[] }) {
  const section = useRef<HTMLElement>(null);
  const jump = useRef(() => {});
  const auto = useRef(() => {});
  const [rolling, setRolling] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const [paused, setPaused] = useState(false);
  const { now, played, next } = useTour(stops.length, onScreen, paused);

  useEffect(() => {
    const root = section.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // Every slide is already printed; Next moves between them.
      setPaused(true);
      setOnScreen(true);
      return;
    }
    const get = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-el="${name}"]`)!;
    const all = (name: string) => [...root.querySelectorAll<HTMLElement>(`[data-el="${name}"]`)];
    const [stage, corners, session, loader, digits, fill, above, below, line, win, controls, metric, hint, skip, mark] = [
      "stage", "corners", "session", "loader", "digits", "fill", "above", "below", "line", "win", "controls", "metric", "hint", "skip", "mark",
    ].map((n) => get(n));
    const canvas = get<HTMLCanvasElement>("canvas");
    const ctx = canvas.getContext("2d", { alpha: false })!;
    const scenes = all("scene");
    const logs = [session, ...scenes].map((el) => [...el.querySelectorAll<HTMLElement>('[data-el="row"]')]);
    const page = document.documentElement;

    let layout: Layout;
    let H = 0;
    let density = 1;
    let beat = 0;
    let last = 0;
    let frame = 0;
    let live = false;

    const set = (el: HTMLElement, text: string) => {
      if (el.textContent !== text) el.textContent = text;
    };
    const place = (el: HTMLElement, box: Record<string, number>) => {
      for (const [k, v] of Object.entries(box)) el.style.setProperty(k, `${Math.round(v)}px`);
    };
    const fade = (el: HTMLElement, alpha: number, rise = 0) => {
      el.style.opacity = alpha.toFixed(3);
      el.style.visibility = alpha > 0 ? "visible" : "hidden";
      if (rise) el.style.transform = `translate3d(0,${(rise * (1 - alpha)).toFixed(2)}px,0)`;
    };
    const target = () => clamp((window.scrollY - root.offsetTop) / (root.offsetHeight - H)) * END;

    const measure = () => {
      const W = stage.clientWidth;
      H = stage.clientHeight;
      const small = W < 1024;
      density = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * density);
      canvas.height = Math.round(H * density);
      const margin = small ? Math.max(28, W * 0.06) : Math.min(104, W * 0.06);

      // Every part of the session starts from the same point.
      const start = small ? 44 : (H - Math.max(...[session, ...scenes].map((el) => el.offsetHeight))) / 2;
      for (const el of [session, ...scenes]) place(el, { left: margin, top: start });

      // Loading.
      const figure = small ? 56 : Math.min(W * 0.15, H * 0.26);
      digits.style.fontSize = `${Math.round(figure)}px`;
      if (small) {
        place(loader, { left: margin, width: W - 2 * margin, top: H - 200 });
      } else {
        const width = figure * 2.7;
        place(loader, { left: W * 0.94 - width, width, top: (H - loader.offsetHeight) / 2 });
      }

      // The name: in the middle, then beside or above the window.
      // Its squares are whole screen pixels wide, so that all of them come out equal.
      const whole = (v: number) => Math.floor(v * density) / density;
      const [long, short] = WORD_W;
      const unit = whole(Math.min((W - (small ? 64 : W * 0.26)) / long, H * 0.036));
      const centre = { unit, x: [whole((W - long * unit) / 2), whole((W - short * unit) / 2)], y: whole(H / 2 - (WORD_H * unit) / 2 - (small ? 24 : 10)) };
      place(above, { bottom: H - centre.y + (small ? 26 : 42) });
      place(below, { top: centre.y + WORD_H * unit + (small ? 28 : 42) });

      // The logo and the name side by side, as tall as each other.
      const from = small ? margin : W * 0.44;
      const column = small ? W - 2 * margin : from - margin - W * 0.024;
      const beside = WORD_H * LOGO + 2;
      const little = whole(Math.min(column, small ? 420 : column) / (long + beside));
      const block = WORD_H * little;
      line.style.width = `${Math.round(column)}px`;
      const gap = small ? 18 : 34;
      const top = whole(small ? HEADER + 20 : (H + HEADER) / 2 - (block + gap + line.offsetHeight) / 2 - 8);
      mark.style.height = `${block}px`;
      place(mark, { left: margin, top });
      const left = { unit: little, x: Math.round(margin + beside * little), y: top };
      place(line, { left: margin, top: top + block + gap });

      // The window: right of the name, or under it on small screens.
      const w = small ? W - 2 * margin : W * 0.965 - from;
      const y0 = small ? top + block + gap + line.offsetHeight + 22 : HEADER + 24;
      const room = H - y0 - (small ? 20 : 40);
      const h = Math.min(room, small ? w * 1.35 : Math.max(w * 0.655, 500));
      place(win, { left: from, top: small ? y0 : y0 + (room - h) / 2, width: w, height: h });

      // The two pictures: right of their words, or under them on small screens.
      const under = Math.max(...scenes.map((el) => el.offsetTop + el.offsetHeight)) + 34;
      layout = {
        W, H, small, centre, left, font: getComputedStyle(metric).fontFamily,
        net: small ? { x: margin + 12, y: under, w: W - 2 * margin - 62, h: Math.min(H - under - 116, W) } : { x: W * 0.5, y: H * 0.12, w: W * 0.4, h: Math.min(H * 0.68, H * 0.88 - 172) },
        plot: small ? { x: margin + 34, y: under + 12, w: W - 2 * margin - 34, h: Math.min(H - under - 124, W * 0.9) } : { x: W * 0.5, y: H * 0.19, w: W * 0.44, h: H * 0.57 },
      };
      place(metric, { left: layout.plot.x, width: layout.plot.w, top: layout.plot.y - (small ? 24 : 36) });
    };

    const render = (t: number) => {
      drawScene(ctx, density, t, layout);

      // 1. Loading: the session types itself while the counter runs.
      const session_ = 1 - span(t, 2.4, 2.75);
      fade(session, session_);
      fade(loader, session_);
      fade(corners, session_);
      fill.style.transform = `scaleX(${loaded(t).toFixed(4)})`;
      set(digits, `${Math.round(loaded(t) * 100)}%`);
      LOGS.forEach((log, n) => {
        let active = -1;
        log.forEach((r, i) => {
          const row = logs[n][i];
          if (r.prompt) {
            set(row.querySelector<HTMLElement>("[data-text]")!, r.text.slice(0, Math.round(clamp((t - r.at) / (r.to! - r.at)) * r.text.length)));
            if (t >= r.at || i === 0) active = i;
          }
          row.style.opacity = i === 0 ? "1" : span(t, r.at - 0.05, r.at + 0.02).toFixed(3);
        });
        log.forEach((r, i) => r.prompt && (logs[n][i].dataset.active = String(i === active)));
      });
      fade(hint, 1 - span(t, 0.05, 0.35));

      // 2. The words beside the network and the curve.
      SCENES.forEach((s, i) => fade(scenes[i], span(t, s.from, s.from + 0.25) * (1 - span(t, s.until - 0.05, s.until + 0.25))));
      fade(metric, span(t, 8.7, 8.95) * (1 - span(t, 12.25, 12.5)));
      const run = training(t);
      set(metric.lastElementChild as HTMLElement, `Epoch ${String(run.epoch).padStart(2, "0")}/${EPOCHS}`);

      // 3. The name stands in the middle, then makes room for the terminal.
      const around = span(t, 13.2, 13.55) * (1 - span(t, 14.1, 14.35));
      fade(above, around);
      fade(below, around);
      const shown = clamp((t - BEATS.pop[0]) / 0.22);
      win.style.opacity = shown.toFixed(3);
      win.style.visibility = shown > 0 ? "visible" : "hidden";
      win.style.transform = `translate3d(0,${(46 * (1 - span(t, ...BEATS.pop))).toFixed(2)}px,0) scale(${mix(0.86, 1, pop(t, ...BEATS.pop)).toFixed(5)})`;
      fade(line, span(t, 15.1, 15.5), 18);
      fade(mark, span(t, 15.1, 15.5), -18);
      const skippable = 1 - span(t, 14.05, 14.25);
      fade(skip, skippable);

      // The title bar arrives with the terminal.
      page.toggleAttribute("data-intro", t < BEATS.pop[0] + 0.25);
      const pinned = window.scrollY <= root.offsetTop + root.offsetHeight - H + 2;
      page.toggleAttribute("data-shot", pinned);
      if (live !== t >= BEATS.pop[1]) setOnScreen((live = t >= BEATS.pop[1]));
    };

    // Scrolling sets a target; the shot glides to it, so wheel steps never show.
    const tick = (time: number) => {
      const dt = Math.min(0.05, last ? (time - last) / 1000 : 0.016);
      last = time;
      const to = target();
      // A jump, such as the Home link, cuts straight to where it lands.
      if (Math.abs(to - beat) > 4) beat = to;
      beat += (to - beat) * (1 - Math.exp(-dt * 6));
      const settled = Math.abs(to - beat) < 0.0008;
      if (settled) beat = to;
      render(beat);
      frame = settled ? 0 : requestAnimationFrame(tick);
      if (settled) last = 0;
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const reset = () => {
      measure();
      render(beat);
      wake();
    };

    let fading: Animation | undefined;
    jump.current = () => {
      halt();
      if (fading?.playState === "running") return;
      const run = (from: number, to: number, duration: number) => stage.animate([{ opacity: from }, { opacity: to }], { duration, easing: to ? "ease-out" : "ease-in", fill: "forwards" });
      const out = (fading = run(1, 0, 220));
      out.onfinish = () => {
        window.scrollTo({ top: root.offsetTop + root.offsetHeight - H, behavior: "instant" });
        beat = target();
        render(beat);
        const back = (fading = run(0, 1, 480));
        out.cancel();
        back.onfinish = () => back.cancel();
      };
    };
    // Auto scroll moves the page itself at an even pace, up to the finished terminal. Any
    // scrolling, touch or key press of the reader's own takes over from it.
    let roll = 0;
    const halt = () => {
      if (!roll) return;
      cancelAnimationFrame(roll);
      roll = 0;
      setRolling(false);
    };
    auto.current = () => {
      if (roll) return halt();
      setRolling(true);
      const length = root.offsetHeight - H;
      let y = window.scrollY - root.offsetTop;
      let before = 0;
      let pace = 0;
      const step = (time: number) => {
        const dt = before ? Math.min(0.05, (time - before) / 1000) : 0;
        before = time;
        // Gathers speed over the first moment and eases into the stop.
        pace += (1 - pace) * (1 - Math.exp(-dt * 2.5));
        y += (length / AUTO) * pace * Math.min(1, 0.12 + (length - y) / (length * 0.03)) * dt;
        window.scrollTo({ top: root.offsetTop + Math.min(y, length), behavior: "instant" });
        if (y >= length - 0.5) return halt();
        roll = requestAnimationFrame(step);
      };
      roll = requestAnimationFrame(step);
    };
    const takeOver = (e: Event) => {
      if (!skip.contains(e.target as Node)) halt();
    };
    const OWN = ["touchmove", "pointerdown", "keydown"] as const;

    // Tabbing to the slideshow before it is on screen brings it on screen.
    const onFocus = () => {
      if (target() < END - 0.5) jump.current();
    };

    // A Home link pressed on this page: the router skips links to where it already is.
    const onHome = (e: MouseEvent) => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !(e.target as Element).closest?.('a[href="/#home"]')) return;
      e.preventDefault();
      jump.current();
    };

    measure();
    beat = target();
    render(beat);
    root.dataset.ready = "";
    const resize = new ResizeObserver(reset);
    resize.observe(stage);
    void document.fonts.ready.then(reset);
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("click", onHome, true);
    window.addEventListener("wheel", halt, { passive: true });
    for (const name of OWN) window.addEventListener(name, takeOver, { passive: true });
    controls.addEventListener("focusin", onFocus);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("scroll", wake);
      window.removeEventListener("click", onHome, true);
      window.removeEventListener("wheel", halt);
      for (const name of OWN) window.removeEventListener(name, takeOver);
      cancelAnimationFrame(roll);
      controls.removeEventListener("focusin", onFocus);
      page.removeAttribute("data-intro");
      page.removeAttribute("data-shot");
    };
  }, []);

  return (
    <section ref={section} className="story" aria-label="Introduction">
      {/* Where every Home link lands: the finished opening, with the sequence above it. */}
      <div id="home" className="story-home" aria-hidden="true" />
      <div data-el="stage" className="story-stage">
        <canvas data-el="canvas" aria-hidden="true" className="story-motion absolute inset-0 size-full" />

        <div data-el="corners" className="story-motion story-corners label absolute inset-x-[4.5%] top-28 justify-between" aria-hidden="true">
          <p>Lat 22.5°N · Lon 75.9°E</p>
          <p>IIT Indore</p>
        </div>
        <div data-el="session" className="story-motion session" aria-hidden="true">
          <Log rows={SESSION} />
        </div>
        <div data-el="loader" className="story-motion loader" aria-hidden="true">
          <p data-el="digits" className="loader-digits">0%</p>
          <div className="loader-line mt-5">
            <i data-el="fill" />
          </div>
          <p className="label mt-3">Loading</p>
        </div>

        {SCENES.map((s) => (
          <div key={s.from} data-el="scene" className="story-motion session" aria-hidden="true">
            <Log rows={s.rows} />
          </div>
        ))}
        <p data-el="metric" className="story-motion label absolute whitespace-pre" aria-hidden="true">
          Training loss
          <span className="absolute right-0" />
        </p>

        <p data-el="above" className="story-motion label absolute inset-x-6 text-center lg:text-sm! lg:tracking-[0.3em]!" aria-hidden="true">
          AI / ML club · IIT Indore
        </p>
        <p data-el="below" className="story-motion absolute inset-x-8 mx-auto max-w-[44ch] text-center text-lead" aria-hidden="true">
          We build, break and ship intelligent systems. Workshops, research and hackathons, engineered in the open.
        </p>

        <div>
          <div className="story-title">
            <BrainMark name="mark" className="story-mark" />
            <h1 className="story-still">
              <span className="sr-only">Cynaptics Club</span>
              <PixelName />
            </h1>
          </div>
          <p data-el="line" className="story-name max-lg:mt-5 text-lead lg:mt-8">
            The AI and machine learning club of IIT Indore. We build, break and ship intelligent systems.
          </p>
        </div>

        <div data-el="win" className="story-window terminal">
          <div className="terminal-bar">
            <div aria-hidden="true">
              <i />
              <i />
              <i />
            </div>
            <span aria-hidden="true">cynaptics-cli</span>
            <p data-el="controls">
              <button type="button" className="hidden motion-reduce:block" onClick={next}>
                Next<span className="sr-only"> slide</span>
              </button>
            </p>
          </div>
          <div className="slides" data-played={played}>
            <Tour stops={stops} now={now} played={played} paused={paused} />
          </div>
        </div>

        <p data-el="hint" className="story-motion label absolute inset-x-0 bottom-21 text-center max-lg:hidden!" aria-hidden="true">
          Scroll
        </p>
        <div data-el="skip" className="story-motion story-moves">
          <button type="button" onClick={() => auto.current()} className="button label">
            {rolling ? "Stop" : "Auto scroll"}
          </button>
          <button type="button" onClick={() => jump.current()} className="button label">
            Scroll to bottom <span aria-hidden="true">&nbsp;↓</span>
          </button>
        </div>
      </div>
    </section>
  );
}
