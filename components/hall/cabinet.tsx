"use client";

/* eslint-disable @next/next/no-img-element -- the shelf and its trophies are cut to match each other pixel for pixel */
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Achievement } from "@/db/queries";
import { cupSrc, heldYear, TrophyText } from "./text";

type Box = number[];
type Place = Record<"wide" | "tall", { zone: Box; edge: number; stand: Box; gap: Box }>;
/** Written by scripts/fit-shelf.py, with its pictures in public/<name>. */
export type Shelf = { shape: Record<"wide" | "tall", { aspect: number; opening: Box }>; places: Record<string, Place | undefined> };
/** Where things are in the cabinet's picture, for its wide and its tall version; hall.css picks one. */
const box = (name: string, wide: Box, tall: Box) => Object.fromEntries("xywh".split("").flatMap((k, i) => [[`--${name}${k}`, `${wide[i]}%`], [`--tall-${name}${k}`, `${tall[i]}%`]]));
const cabinetStyle = ({ wide, tall }: Shelf["shape"]) => ({ "--aspect": wide.aspect, "--tall-aspect": tall.aspect, ...box("", wide.opening, tall.opening) }) as React.CSSProperties;
const spotStyle = (p: Place) => ({ ...box("", p.wide.zone, p.tall.zone), ...box("s", p.wide.stand, p.tall.stand), "--edge": `${p.wide.edge}%`, "--tall-edge": `${p.tall.edge}%` }) as React.CSSProperties;

const EASE = "cubic-bezier(0.45, 0, 0.15, 1)";
/** Where a trophy's foot is on its picture, from the top; also in scripts/fit-shelf.py and hall.css. */
const FOOT = 0.962;
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Upright screens get the tall cabinet. */
const UPRIGHT = "(max-aspect-ratio: 1/1)";
const sizes = (name: string, layout: string, widths: number[]) => widths.map((w) => `/${name}/${layout}-${w}.webp ${w}w`).join(", ");
const gapSrc = (name: string, layout: string, slug: string) => `/${name}/${layout}-without-${slug}.webp`;
/** Fetches what is needed to take a trophy out: its own picture, and the shelf without it. */
const prepare = (name: string, a: Achievement) => {
  const layout = window.matchMedia(UPRIGHT).matches ? "tall" : "wide";
  return Promise.all(
    [cupSrc(name, layout, a.slug), gapSrc(name, layout, a.slug)].map((src) => {
      const picture = new window.Image();
      picture.src = src;
      return picture.decode().catch(() => {});
    }),
  );
};

/** A lit cabinet behind one pair of glass doors. The trophies in it are part of its picture.
 *  Choosing one opens the doors and brings it out to stand in front of its own picture, beside
 *  its story, with the title bar still in place; putting it back shuts them again. */
export function Cabinet({ items: all, shelf: { shape, places }, name }: { items: Achievement[]; shelf: Shelf; name: string }) {
  const items = all.filter((a) => places[a.slug]);
  const cabinet = useRef<HTMLDivElement>(null);
  const room = useRef<HTMLDivElement>(null);
  const flyer = useRef<HTMLImageElement>(null);
  const from = useRef<DOMRect | null>(null);
  const returned = useRef<HTMLElement | null>(null);
  const [slug, setSlug] = useState<string>();
  /** shut, on its way out, standing in the room, or on its way back */
  const [phase, setPhase] = useState<"shut" | "out" | "open" | "back">("shut");
  const at = items.findIndex((a) => a.slug === slug);
  const item = items[at];
  const busy = phase !== "shut";
  const hole = item && busy ? places[item.slug] : undefined;

  const place = useCallback((of: string) => cabinet.current?.querySelector<HTMLElement>(`[data-trophy="${of}"]`), []);
  /** The transform that puts the opened trophy exactly over its spot on the shelf. */
  const over = (spot: DOMRect, grow = 1, rise = 0) => {
    // The frame around the picture, which stays put while the picture itself is on its way.
    const own = flyer.current!.closest(".hall-spot")!.getBoundingClientRect();
    // Measured from the middle of the foot, where a trophy stands, and which it is scaled from.
    return `translate(${spot.left + spot.width / 2 - own.left - own.width / 2}px, ${spot.top + spot.height * FOOT - own.top - own.height * FOOT - rise}px) scale(${(spot.width / own.width) * grow})`;
  };

  const open = async (a: Achievement) => {
    if (busy) return;
    await prepare(name, a);
    from.current = place(a.slug)?.parentElement?.querySelector(".hall-stand")?.getBoundingClientRect() ?? null;
    setSlug(a.slug);
    setPhase("out");
  };
  useEffect(() => {
    if (phase !== "out" || !flyer.current) return;
    if (!from.current || calm()) return setPhase("open");
    // It waits for the doors, appears exactly over itself, and only then leaves the shelf's picture
    // (hall.css, .hall-gap); it is lifted off the board, then carried across.
    const spot = over(from.current);
    const flight = flyer.current.animate(
      [
        { transform: spot, opacity: 0 },
        { transform: spot, opacity: 0, offset: 0.24 },
        { transform: spot, opacity: 1, offset: 0.28 },
        { transform: spot, opacity: 1, offset: 0.36, easing: "ease-in-out" },
        { transform: over(from.current, 1.06, 12), opacity: 1, offset: 0.5, easing: EASE },
        { transform: "none", opacity: 1 },
      ],
      { duration: 1450 },
    );
    flight.onfinish = () => setPhase("open");
    return () => flight.cancel();
  }, [phase]);

  const close = useCallback(async () => {
    const el = flyer.current;
    const button = slug && place(slug);
    if (!el || !button || (phase !== "open" && phase !== "out")) return;
    if (!calm()) {
      setPhase("back");
      room.current!.scrollTo({ top: 0, behavior: "instant" });
      const spot = button.parentElement!.querySelector(".hall-stand")!.getBoundingClientRect();
      await el
        .animate(
          [
            // From wherever it is, if it is still on its way out.
            { transform: getComputedStyle(el).transform, opacity: 1, easing: EASE },
            { transform: over(spot, 1.06, 12), opacity: 1, offset: 0.66, easing: "ease-in-out" },
            { transform: over(spot), opacity: 1, offset: 0.8 },
            { transform: over(spot), opacity: 1, offset: 0.94 },
            { transform: over(spot), opacity: 0 },
          ],
          { duration: 1150, fill: "forwards" },
        )
        .finished.catch(() => {});
    }
    returned.current = button;
    setPhase("shut");
  }, [phase, place, slug]);
  const step = useCallback(
    (by: number) => {
      if (phase !== "open") return;
      setSlug(items[(at + by + items.length) % items.length].slug);
      room.current?.scrollTo({ top: 0 });
      room.current?.setAttribute("data-stepped", "");
    },
    [at, items, phase],
  );

  // While a trophy is out, only it and the title bar can be reached.
  useEffect(() => {
    if (!busy) return;
    const behind = [cabinet.current, ...document.querySelectorAll<HTMLElement>("[data-behind], #contact")].filter((el) => el !== null);
    behind.forEach((el) => (el.inert = true));
    room.current?.focus({ preventScroll: true });
    return () => {
      behind.forEach((el) => (el.inert = false));
      returned.current?.focus({ preventScroll: true });
    };
  }, [busy]);
  useEffect(() => {
    if (!busy) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") void close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    const onHere = (e: MouseEvent) => {
      if ((e.target as Element).closest?.('a[href="/hall-of-fame"]')) void close();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("click", onHere);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("click", onHere);
    };
  }, [busy, close, step]);

  return (
    <>
      <div ref={cabinet} className="hall-cabinet dark" style={cabinetStyle(shape)} data-open={busy || undefined}>
        <picture>
          <source media={UPRIGHT} srcSet={sizes(name, "tall", [720, 1240])} sizes="100vw" />
          <img className="hall-shelf" alt="" src={`/${name}/wide-1500.webp`} srcSet={sizes(name, "wide", [1500, 2600])} sizes="100vw" draggable={false} fetchPriority="high" />
        </picture>
        {/* The shelf without the trophy that is out. */}
        {hole ? (
          <picture>
            <source media={UPRIGHT} srcSet={gapSrc(name, "tall", item.slug)} />
            <img className="hall-gap" alt="" src={gapSrc(name, "wide", item.slug)} data-phase={phase} style={box("g", hole.wide.gap, hole.tall.gap) as React.CSSProperties} />
          </picture>
        ) : null}
        <ul>
          {items.map((a) => {
            const p = places[a.slug]!;
            const [x, y, w, h] = p.wide.zone;
            return (
              <li key={a.slug} style={spotStyle(p)}>
                <button type="button" data-trophy={a.slug} data-large={h > 60 || undefined} data-high={y < 10 || undefined} data-side={x + w / 2 > 51 ? "left" : "right"} onPointerEnter={() => void prepare(name, a)} onFocus={() => void prepare(name, a)} onClick={() => void open(a)} data-meet={a.shelf === "meet" || undefined} aria-label={`${a.label} ${heldYear(a)}: ${a.placing}. Take it out`}>
                  <span className="hall-plate">
                    <strong>
                      {a.label}
                      <span> - {heldYear(a)}</span>
                    </strong>
                    <span>{a.placing}</span>
                  </span>
                  <span className="hall-preview" aria-hidden="true">
                    {a.photo && <Image src={a.photo} alt="" width={320} height={180} sizes="18rem" className="aspect-video w-full object-cover" />}
                    <span>
                      <strong>{a.label}: {a.placing.toLowerCase()}</strong>
                      <span>{a.summary}</span>
                      <em>Click to open</em>
                    </span>
                  </span>
                </button>
                <span className="hall-stand" />
              </li>
            );
          })}
        </ul>
        <div className="hall-doors" aria-hidden="true">
          <i />
          <i />
        </div>
      </div>

      {item && busy && (
        <div ref={room} role="dialog" aria-labelledby="trophy-title" tabIndex={-1} className="hall-room dark" data-phase={phase}>
          <div className="shell hall-open">
            <div className="hall-exhibit">
              {item.photo && <Image key={item.slug} src={item.photo} alt={item.photoAlt ?? ""} width={1200} height={900} quality={90} sizes="(min-width: 64rem) 40vw, 80vw" loading="eager" className="hall-photo" />}
              <span className="hall-spot">
                <picture>
                  <source media={UPRIGHT} srcSet={cupSrc(name, "tall", item.slug)} />
                  <img ref={flyer} className="hall-cup" src={cupSrc(name, "wide", item.slug)} alt="" width={720} height={1000} draggable={false} />
                </picture>
              </span>
            </div>
            <div className="hall-story" key={item.slug}>
              <TrophyText item={item} as="h2" id="trophy-title" />
            </div>
            <div className="hall-actions">
              <button type="button" className="button hall-return" onClick={() => void close()}>
                Put it back on the shelf
              </button>
              <p>
                <button type="button" onClick={() => step(-1)}>Previous</button>
                <button type="button" onClick={() => step(1)}>Next</button>
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
