/* A rangoli for the two edges of the page, drawn as half circles that the page's edge cuts, so
   that the left and the right are mirror images. A large one stands between two small ones, on
   a string of beads. Everything is worked out from a few rings: petals, dots and a woven line,
   as in the kolams drawn on doorsteps. */

const f = (n: number) => +n.toFixed(1);
const at = (r: number, a: number) => [f(r * Math.cos(a)), f(r * Math.sin(a))] as const;
/** The angles of a ring of `n`, on the half that is seen. */
const around = (n: number, half = 0) => Array.from({ length: n }, (_, i) => ((i + half) / n) * 2 * Math.PI).filter((a) => Math.cos(a) > -0.15);

/** A pointed petal from radius `r` out to `to`, `w` wide. */
const petal = (r: number, to: number, w: number) => (a: number) => {
  const turn = (x: number, y: number) => `${f(x * Math.cos(a) - y * Math.sin(a))} ${f(x * Math.sin(a) + y * Math.cos(a))}`;
  const l = to - r;
  return `M${turn(r, 0)}C${turn(r + l * 0.22, w)} ${turn(r + l * 0.62, w * 0.95)} ${turn(to, 0)}C${turn(r + l * 0.62, -w * 0.95)} ${turn(r + l * 0.22, -w)} ${turn(r, 0)}Z`;
};
const petals = (n: number, r: number, to: number, w: number, half = 0) => around(n, half).map(petal(r, to, w)).join("");
/** Two lines weaving through each other around the ring. */
const weave = (r: number, by: number, n: number) =>
  [1, -1].map((s) => Array.from({ length: 241 }, (_, i) => {
    const a = (i / 240 - 0.5) * 1.1 * Math.PI;
    return `${i ? "L" : "M"}${at(r + s * by * Math.cos(a * n), a).join(" ")}`;
  }).join("")).join("");
/** Round scallops along the ring. */
const scallops = (n: number, r: number) => {
  const step = (2 * Math.PI) / n;
  const size = f(r * Math.sin(step / 2));
  return around(n).map((a) => `M${at(r, a - step / 2).join(" ")}A${size} ${size} 0 0 1 ${at(r, a + step / 2).join(" ")}`).join("");
};
const Dots = ({ n, r, size, half = 0 }: { n: number; r: number; size: number; half?: number }) =>
  around(n, half).map((a) => <circle key={a} cx={at(r, a)[0]} cy={at(r, a)[1]} r={size} />);

const Large = () => (
  <>
    <path className="rangoli-fill" d={petals(8, 15, 50, 9)} />
    <path d={petals(8, 15, 50, 9, 0.5)} />
    <circle r="11" className="rangoli-fill" />
    <circle r="57" />
    <circle r="69" />
    <g className="rangoli-white"><Dots n={28} r={63} size={2.3} /></g>
    <path d={weave(82, 7, 20)} />
    <g className="rangoli-fill"><Dots n={20} r={82} size={2.1} half={0.5} /></g>
    <circle r="95" strokeWidth="2.6" />
    <path d={petals(16, 98, 152, 14, 0.5)} />
    <path className="rangoli-white" d={petals(16, 98, 150, 13.5)} />
    <path className="rangoli-fill" d={petals(16, 104, 138, 6.5)} />
    <path className="rangoli-fill" d={petals(16, 122, 144, 4, 0.5)} />
    <path d={scallops(32, 160)} />
    <g className="rangoli-fill">
      <Dots n={16} r={160} size={3.2} />
      <Dots n={32} r={181} size={2.4} half={0.5} />
      <Dots n={16} r={190} size={1.8} half={0.5} />
    </g>
  </>
);
const Small = () => (
  <>
    <circle r="7" className="rangoli-fill" />
    <path className="rangoli-white" d={petals(12, 11, 44, 7)} />
    <path className="rangoli-fill" d={petals(12, 15, 36, 3.2)} />
    <circle r="51" strokeWidth="2.4" />
    <path d={weave(61, 5.5, 16)} />
    <g className="rangoli-fill"><Dots n={16} r={61} size={1.8} half={0.5} /></g>
    <path d={scallops(24, 72)} />
    <g className="rangoli-fill"><Dots n={24} r={87} size={2.2} half={0.5} /></g>
  </>
);
/** A bud on the edge, between two circles. */
const Link = ({ y }: { y: number }) => (
  <g transform={`translate(0 ${y})`}>
    <path className="rangoli-white" d={petal(0, 36, 8)(0)} />
    <path className="rangoli-fill" d={petal(5, 28, 3.8)(0)} />
    <circle className="rangoli-fill" cx="43" r="2.4" />
  </g>
);

export function Rangoli() {
  const half = (
    <svg viewBox="0 0 196 848" className="rangoli" aria-hidden="true">
      <g transform="translate(0 424)"><Large /></g>
      <g transform="translate(0 92)"><Small /></g>
      <g transform="translate(0 756)"><Small /></g>
      <Link y={208} />
      <Link y={640} />
    </svg>
  );
  return <>{half}{half}</>;
}
