/* "CYNAPTICS" over "CLI" as terminal block lettering. It is drawn rather than typed out, so the
   blocks join up whatever font the visitor's device falls back to. */
const GLYPHS: Record<string, string[]> = {
  C: [" ██████╗", "██╔════╝", "██║     ", "██║     ", "╚██████╗", " ╚═════╝"],
  Y: ["██╗   ██╗", "╚██╗ ██╔╝", " ╚████╔╝ ", "  ╚██╔╝  ", "   ██║   ", "   ╚═╝   "],
  N: ["███╗   ██╗", "████╗  ██║", "██╔██╗ ██║", "██║╚██╗██║", "██║ ╚████║", "╚═╝  ╚═══╝"],
  A: [" █████╗ ", "██╔══██╗", "███████║", "██╔══██║", "██║  ██║", "╚═╝  ╚═╝"],
  P: ["██████╗ ", "██╔══██╗", "██████╔╝", "██╔═══╝ ", "██║     ", "╚═╝     "],
  T: ["████████╗", "╚══██╔══╝", "   ██║   ", "   ██║   ", "   ██║   ", "   ╚═╝   "],
  I: ["██╗", "██║", "██║", "██║", "██║", "╚═╝"],
  S: ["███████╗", "██╔════╝", "███████╗", "╚════██║", "███████║", "╚══════╝"],
  L: ["██╗     ", "██║     ", "██║     ", "██║     ", "███████╗", "╚══════╝"],
};
/** Double-line pieces in a cell 6 wide and 12 high: outer line, then inner line. */
const LINES: Record<string, string> = {
  "═": "M0 5h6M0 7h6",
  "║": "M2 0v12M4 0v12",
  "╗": "M0 5h4v7M0 7h2v5",
  "╔": "M6 5h-4v7M6 7h-2v5",
  "╝": "M0 7h4v-7M0 5h2v-5",
  "╚": "M6 7h-4v-7M6 5h-2v-5",
};

const rows = ["CYNAPTICS", "CLI"].flatMap((word) => Array.from({ length: 6 }, (_, r) => [...word].map((c) => GLYPHS[c][r]).join("")));
const width = rows[0].length * 6;
const blocks = rows.flatMap((row, y) => [...row.matchAll(/█+/g)].map((m) => `M${m.index * 6} ${y * 12}h${m[0].length * 6}v12h-${m[0].length * 6}z`)).join("");
const lines = rows.flatMap((row, y) => [...row].map((c, x) => (LINES[c] ? LINES[c].replace(/M(\d+) (\d+)/g, (_, a, b) => `M${x * 6 + +a} ${y * 12 + +b}`) : ""))).join("");

export function Banner() {
  return (
    <svg viewBox={`0 0 ${width} ${rows.length * 12}`} className="tour-banner" aria-hidden="true">
      <path d={blocks} fill="currentColor" shapeRendering="crispEdges" />
      <path d={lines} fill="none" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}
