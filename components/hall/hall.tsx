import Image from "next/image";
import { getAchievements } from "@/db/queries";
import { Cabinet } from "./cabinet";
import octagon from "./shelf-octagon.json";
import rows from "./shelf.json";
import { cupSrc, TrophyText } from "./text";

const GROUPS = [
  { shelf: "meet", title: "Inter IIT Tech Meet" },
  { shelf: "problem", title: "AI/ML problem statements" },
];

/** The two cabinets there are; "shelf" has three rows, "shelf-octagon" a ring around Tech Meet 12.0. */
const DESIGNS = { shelf: rows, "shelf-octagon": octagon };

/** One branch of the inlay, growing up from the middle: pairs of leaves that get smaller towards the tip. */
const LEAVES = Array.from({ length: 11 }, (_, i) => {
  const size = 1 - i * 0.045;
  return { y: -34 - i * 27, long: 40 * size, wide: 9.5 * size };
});
const Branch = ({ turn }: { turn?: boolean }) => (
  <g transform={turn ? "scale(1 -1)" : undefined}>
    <path d="M0 -16V-326" className="hall-stem" />
    {LEAVES.flatMap(({ y, long, wide }) =>
      [-52, 52].map((lean) => (
        <g key={`${y}${lean}`} transform={`translate(0 ${y}) rotate(${lean})`}>
          <path d={`M0 0C${-wide} ${-long * 0.3} ${-wide} ${-long * 0.65} 0 ${-long}Z`} fill={lean < 0 ? "#dcb468" : "#8d6426"} />
          <path d={`M0 0C${wide} ${-long * 0.3} ${wide} ${-long * 0.65} 0 ${-long}Z`} fill={lean < 0 ? "#8d6426" : "#dcb468"} />
        </g>
      )),
    )}
    <path d="M0 -322C-7 -334 -6 -345 0 -358Z" fill="#dcb468" />
    <path d="M0 -322C7 -334 6 -345 0 -358Z" fill="#8d6426" />
  </g>
);
/** The panel on either side of the cabinet: a brass laurel, as on the trophies' plates, in a frame
 *  with the cut corners of the box in the middle. */
const SidePanel = () => (
  <div className="hall-side" aria-hidden="true">
    <div className="hall-panel">
      <svg viewBox="-42 -362 84 724">
        <Branch />
        <Branch turn />
        <path d="M-6 -15H6L15 -6V6L6 15H-6L-15 6V-6Z" fill="#141c33" stroke="#c99a4b" strokeWidth="2" />
        <path d="M0 -7L7 0L0 7L-7 0Z" fill="#dcb468" />
        <path d="M0 -7L7 0L0 7Z" fill="#8d6426" />
      </svg>
    </div>
  </div>
);

/** The cabinet, then a row for each trophy in it. */
export async function Hall({ design }: { design: keyof typeof DESIGNS }) {
  const all = await getAchievements();
  const groups = GROUPS.map((g) => ({ ...g, items: all.filter((a) => a.shelf === g.shelf) }));
  return (
    <>
      <section className="hall">
        <h1 className="sr-only">Hall of Fame</h1>
        <SidePanel />
        <Cabinet items={groups.flatMap((g) => g.items)} shelf={DESIGNS[design]} name={design} />
        <SidePanel />
      </section>
      <div data-behind>
        {groups.map((g) => (
          <section key={g.shelf} className="even:bg-panel" aria-label={g.title}>
            <div className="shell band">
              <h2 className="display text-title">{g.title}</h2>
              <ul className="hall-rows">
                {g.items.map((a) => (
                  <li key={a.slug}>
                    <div className="hall-exhibit">
                      {a.photo && <Image src={a.photo} alt={a.photoAlt ?? ""} width={1200} height={900} quality={90} sizes="(min-width: 64rem) 45vw, 90vw" className="hall-photo" />}
                      <span className="hall-spot">
                        <Image className="hall-cup" src={cupSrc(design, "wide", a.slug)} alt="" width={720} height={1000} quality={90} sizes="18rem" />
                      </span>
                    </div>
                    <div><TrophyText item={a} /></div>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
