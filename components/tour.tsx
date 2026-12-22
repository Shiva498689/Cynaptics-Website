"use client";

import Image from "next/image";
import { Banner } from "./banner";
import { type CSSProperties, useEffect, useRef, useState } from "react";

type Photo = { src: string; alt: string; position: string };
/** `about` marks its key words with **double asterisks**. The stop without a photo shows
 *  the club's banner instead. */
export type TourStop = { command: string; title: string; about: string; photo?: Photo };

/** Milliseconds per typed character, and between the last one and the output. */
const KEY = 42;
const ENTER = 320;
const HOLD = 6500;

/** Which stop is showing. Nothing plays until `ready`; it then starts from the first
 *  stop, and goes back to a bare prompt whenever `ready` is withdrawn. */
export function useTour(count: number, ready: boolean, paused: boolean) {
  const start = { now: 0, played: false };
  const [state, set] = useState(start);
  const next = () => set((s) => ({ now: (s.now + 1) % count, played: true }));
  useEffect(() => {
    if (!ready) return set(start);
    if (paused) return;
    const timer = setTimeout(state.played ? next : () => set({ ...start, played: true }), state.played ? HOLD : 350);
    return () => clearTimeout(timer);
  }, [ready, paused, state.now, state.played]);
  return { ...state, next };
}

/** Squares across the picture at each stage of it coming into focus. */
const STAGES = [12, 20, 34, 60];
const STAGE_MS = 95;
const GAIN = 1.25;
const BLACK = [10, 10, 11];
const BLUE = [63, 169, 245];

/** Between glitches, and between the frames of one. */
const CALM = 1100;
const JOLT_MS = 80;
const JOLTS = 5;

/** The part of the photo that shows, in the site's colours, `across` pixels wide. */
function tinted(img: HTMLImageElement, photo: Photo, across: number) {
  const [px, py] = photo.position.split(" ").map((v) => parseFloat(v) / 100);
  const ratio = img.clientWidth / img.clientHeight || 4 / 3;
  const w = Math.min(img.naturalWidth, img.naturalHeight * ratio);
  const h = w / ratio;
  const el = document.createElement("canvas");
  el.width = across;
  el.height = Math.max(1, Math.round(across / ratio));
  const ctx = el.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, (img.naturalWidth - w) * px, (img.naturalHeight - h) * py, w, h, 0, 0, el.width, el.height);
  const data = ctx.getImageData(0, 0, el.width, el.height);
  for (let i = 0; i < data.data.length; i += 4) {
    const light = Math.min(1, ((data.data[i] * 0.3 + data.data[i + 1] * 0.59 + data.data[i + 2] * 0.11) / 255) * GAIN);
    // Dark to black, middle to blue, light to white.
    const [a, b, k] = light < 0.6 ? [BLACK, BLUE, light / 0.6] : [BLUE, [255, 255, 255], (light - 0.6) / 0.4];
    for (let c = 0; c < 3; c++) data.data[i + c] = a[c] + (b[c] - a[c]) * k;
  }
  ctx.putImageData(data, 0, 0);
  return el;
}

/** A photo that arrives as large blue squares, sharpens, and then shows in its own
 *  colours; while it is up, strips and patches of it glitch back to blue every so often. */
function PixelPhoto({ photo, playing, paused, delay }: { photo: Photo; playing: boolean; paused: boolean; delay: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const arrived = useRef(false);
  useEffect(() => {
    const el = canvas.current;
    const img = image.current;
    const ctx = el?.getContext("2d");
    if (!playing) arrived.current = false;
    if (!playing || !el || !img || !ctx || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer: ReturnType<typeof setTimeout>;
    const wait = (ms: number, then: () => void) => (timer = setTimeout(then, ms));
    const arrive = (stage: number) => {
      if (stage < STAGES.length && img.naturalWidth) {
        const next = tinted(img, photo, STAGES[stage]);
        [el.width, el.height] = [next.width, next.height];
        ctx.drawImage(next, 0, 0);
        el.style.visibility = "visible";
        return wait(STAGE_MS, () => arrive(stage + 1));
      }
      el.style.visibility = "hidden";
      arrived.current = true;
      if (!paused) wait(CALM * 0.6, () => glitch());
    };
    let fine: HTMLCanvasElement | undefined;
    let coarse: HTMLCanvasElement;
    const glitch = (left = JOLTS) => {
      if (!img.naturalWidth) return wait(CALM, () => glitch());
      if (!fine) {
        fine = tinted(img, photo, 480);
        coarse = tinted(img, photo, 26);
      }
      if (!left) {
        el.style.visibility = "hidden";
        return wait(CALM * (0.7 + Math.random() * 0.6), () => glitch());
      }
      const [w, h] = [(el.width = fine.width), (el.height = fine.height)];
      ctx.imageSmoothingEnabled = false;
      for (let i = 0; i < 4; i++) {
        const tall = Math.round(h * (0.03 + Math.random() * 0.09));
        const y = Math.round(Math.random() * (h - tall));
        const slip = Math.round((Math.random() - 0.5) * w * 0.16);
        // What slips off one side comes back on the other.
        for (const x of [slip, slip - Math.sign(slip) * w]) ctx.drawImage(fine, 0, y, w, tall, x, y, w, tall);
      }
      const [cols, rows] = [coarse.width, coarse.height];
      for (let i = 0; i < 3; i++) {
        const [cw, ch] = [3 + Math.floor(Math.random() * 7), 1 + Math.floor(Math.random() * 4)];
        const [cx, cy] = [Math.floor(Math.random() * (cols - cw)), Math.floor(Math.random() * (rows - ch))];
        ctx.drawImage(coarse, cx, cy, cw, ch, (cx / cols) * w, (cy / rows) * h, (cw / cols) * w, (ch / rows) * h);
      }
      el.style.visibility = "visible";
      wait(JOLT_MS, () => glitch(left - 1));
    };
    if (!arrived.current) wait(delay, () => arrive(0));
    else if (!paused) wait(CALM * 0.6, () => glitch());
    return () => {
      clearTimeout(timer);
      el.style.visibility = "hidden";
    };
  }, [playing, paused, delay, photo.src, photo.position]);
  return (
    <div className="tour-image">
      <Image ref={image} src={photo.src} alt={photo.alt} fill quality={90} sizes="(min-width: 1024px) 32vw, 52vw" loading="eager" className="object-cover" style={{ objectPosition: photo.position }} />
      <canvas ref={canvas} aria-hidden="true" />
    </div>
  );
}

const Prompt = () => <span className="text-blue">$ </span>;

/** One stop at a time, as a shell would show it: the command is typed, its output
 *  prints underneath, and a new prompt waits below that. */
export function Tour({ stops, now, played, paused }: { stops: TourStop[]; now: number; played: boolean; paused: boolean }) {
  return stops.map((s, i) => {
    const typing = s.command.length * KEY;
    const words = (
      <div className="tour-words">
        {!s.photo && <Banner />}
        <h2 className={s.photo ? undefined : "sr-only"}>{s.title}</h2>
        <p>{s.about.split("**").map((part, k) => (k % 2 ? <strong key={k}>{part}</strong> : part))}</p>
      </div>
    );
    return (
      <div key={s.command} className="slide" data-state={i !== now ? "idle" : played ? "in" : "first"} aria-hidden={i !== now} style={{ "--n": s.command.length, "--typing": `${typing}ms`, "--out": `${typing + ENTER}ms` } as CSSProperties}>
        <p className="tour-line"><Prompt /><span className="tour-typed">{s.command}</span><span className="tour-cursor" /></p>
        {s.photo ? (
          <div className="tour-photo">
            {words}
            <PixelPhoto photo={s.photo} playing={i === now && played} delay={typing + ENTER} paused={paused} />
          </div>
        ) : (
          words
        )}
        <p className="tour-line tour-after" aria-hidden="true"><Prompt /><span className="tour-cursor" /></p>
      </div>
    );
  });
}
