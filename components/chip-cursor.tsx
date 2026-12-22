"use client";

import { useEffect } from "react";

const NAVY = "#0e1b3a";
/* The chip sits 22px right of and below the arrow's tip (public/cursor). A signal leaves it on
   three pins a side. */
const TRACES = [-3, 0, 3].flatMap((p) => [[p, -9, p * 2.2, -19], [p, 9, p * 2.2, 19], [-9, p, -19, p * 2.2], [9, p, 19, p * 2.2]]).map(([a, b, c, d]) => `M${a} ${b}L${c} ${d}`).join("");
const PULSE = `<svg viewBox="-24 -24 48 48" width="48" height="48" fill="none" stroke-linecap="round" stroke-linejoin="round">
<g stroke="#fff" stroke-width="3.6"><path pathLength="1" d="${TRACES}"/></g><g stroke="${NAVY}" stroke-width="1.5"><path pathLength="1" d="${TRACES}"/></g>
<rect x="-7" y="-7" width="14" height="14" rx="2" stroke="#3fa9f5" stroke-width="2"/></svg>`;

/** Pressing the mouse sends a short signal out of the chip in the cursor. The cursor itself is
 *  the system's own, with pictures set in globals.css. */
export function ChipCursor() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const press = (e: PointerEvent) => {
      // Where the usual text or menu cursor shows there is no chip.
      if (e.pointerType !== "mouse" || !getComputedStyle(e.target as Element).cursor.includes("/cursor/chip")) return;
      const el = document.createElement("div");
      el.className = "chip-pulse";
      el.setAttribute("aria-hidden", "true");
      el.innerHTML = PULSE;
      el.style.left = `${e.clientX + 22 - 24}px`;
      el.style.top = `${e.clientY + 22 - 24}px`;
      document.body.append(el);
      const timing = { duration: 380, easing: "ease-out", fill: "both" } as const;
      el.querySelector("rect")!.animate([{ transform: "scale(0.9)", opacity: 1 }, { transform: "scale(1.9)", opacity: 0.9, offset: 0.5 }, { transform: "scale(2.6)", opacity: 0 }], timing);
      const lines = [...el.querySelectorAll("g")].map((g) => g.animate([{ transform: "scale(0.55)", opacity: 0 }, { transform: "scale(0.75)", opacity: 1, offset: 0.2 }, { transform: "scale(1)", opacity: 1, offset: 0.6 }, { transform: "scale(1.15)", opacity: 0 }], timing));
      lines[0].onfinish = () => el.remove();
    };
    window.addEventListener("pointerdown", press, { passive: true, capture: true });
    return () => window.removeEventListener("pointerdown", press, { capture: true });
  }, []);
  return null;
}
