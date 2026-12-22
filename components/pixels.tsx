import type { CSSProperties } from "react";
import { pixels } from "@/lib/pixels";

/** The club name in the opening's pixel lettering, one drawing per word. */
export function PixelName() {
  return ["CYNAPTICS", "CLUB"].map((word) => {
    const { width, squares } = pixels(word);
    return (
      <svg key={word} viewBox={`0 0 ${width} 5`} style={{ "--w": width } as CSSProperties} fill="currentColor" shapeRendering="geometricPrecision" aria-hidden="true">
        <path d={squares.map((p) => `M${p.x} ${p.y}h1v1h-1z`).join("")} />
      </svg>
    );
  });
}
