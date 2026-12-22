"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { BRANCHES, LEVELS, type Step } from "@/lib/roadmap";

const ALL = [...LEVELS, ...BRANCHES];
/** The path from left to right, and under it the guide to whichever step is chosen. */
export function Roadmap({ intro }: { intro: ReactNode }) {
  const [now, setNow] = useState(ALL[0].id);
  const map = useRef<HTMLDivElement>(null);
  const guide = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const read = () => ALL.some((s) => `#${s.id}` === location.hash) && setNow(location.hash.slice(1));
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  // On narrow screens the map scrolls sideways; keep the chosen step in view.
  useEffect(() => {
    const el = map.current;
    const step = el?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!el || !step) return;
    const [box, frame] = [step.getBoundingClientRect(), el.getBoundingClientRect()];
    el.scrollBy({ left: box.left + box.width / 2 - frame.left - frame.width / 2 });
  }, [now]);

  const choose = (id: string, jump?: boolean) => {
    setNow(id);
    history.replaceState(null, "", `#${id}`);
    if (jump) guide.current?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  return (
    <>
      <section className="map-screen grid-lines bg-blue" aria-label="The path">
        {intro}
        <div ref={map} className="map-scroll" tabIndex={0} role="group" aria-label="Map of the path, from left to right">
          <ol className="map shell">
            {ALL.map((s, i) => {
              const option = i - LEVELS.length;
              return (
                <li key={s.id} style={{ gridColumn: `${i + 1} / span 2` }}>
                  <button type="button" className="map-step" data-option={option >= 0 || undefined} aria-pressed={now === s.id} aria-controls={`guide-${s.id}`} onClick={() => choose(s.id, true)}>
                    <span className="map-box"><b>{s.short}</b><span>{s.about}</span></span>
                    <span className="map-dot">{option < 0 ? i + 1 : "ABC"[option]}</span>
                  </button>
                </li>
              );
            })}
            <li className="map-note">Then choose A, B or C</li>
          </ol>
        </div>
      </section>

      <div ref={guide}>
        {ALL.map((s, i) => {
          const [before, after] = [ALL[i - 1], ALL[i + 1]];
          return (
            <section key={s.id} id={`guide-${s.id}`} hidden={now !== s.id} aria-labelledby={`title-${s.id}`} className="shell py-14 lg:py-20">
              <div className="grid gap-x-20 gap-y-10 lg:grid-cols-[1fr_1.35fr]">
                <div>
                  <h2 id={`title-${s.id}`} className="display text-title">{s.title}</h2>
                  <p className="mt-3 font-medium">{i < LEVELS.length ? `Level ${i + 1} of ${LEVELS.length}` : "Choose one of three"}</p>
                  <p className="mt-6 max-w-[50ch] text-lead">{s.why}</p>
                  <dl className="mt-8 grid gap-5 border-t border-line pt-6">
                    <div><dt className="font-semibold">Focus on</dt><dd className="mt-1 max-w-[50ch] text-muted">{s.focus}</dd></div>
                    <div><dt className="font-semibold">Leave for later</dt><dd className="mt-1 max-w-[50ch] text-muted">{s.later}</dd></div>
                  </dl>
                </div>
                <div>
                  <ol className="guide-steps">
                    {s.steps.map((step) => (
                      <li key={step.text}>
                        <p>{step.text}</p>
                        {step.link && <a href={step.link.href} className="link mt-1 inline-block py-1 font-medium">{step.link.label}</a>}
                      </li>
                    ))}
                  </ol>
                  <div className="mt-8 rounded-xl bg-blue p-6 sm:p-8">
                    <h3 className="text-heading font-semibold">Then build this</h3>
                    <p className="mt-2 max-w-[62ch]">{s.build}</p>
                    <p className="mt-4 max-w-[62ch]"><strong className="font-semibold">Move on when: </strong>{s.done}</p>
                  </div>
                </div>
              </div>
              <div className="mt-10 flex flex-wrap gap-3">
                {before && <button type="button" onClick={() => choose(before.id, true)} className="min-h-12 rounded-full border border-ink/30 px-6 font-medium hover:border-ink">Back to {before.short}</button>}
                {after && <button type="button" onClick={() => choose(after.id, true)} className="button">Next: {after.short}</button>}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
