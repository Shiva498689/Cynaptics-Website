import Image from "next/image";
import { getAchievements } from "@/db/queries";
import { pixels } from "@/lib/pixels";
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

/** A word standing upright beside the cabinet, one letter over the other. The page's heading says
 *  the same, so it is left out for screen readers. */
const SideWord = ({ word }: { word: string }) => (
  <p className="hall-word" aria-hidden="true">
    {[...word].map((letter, i) => {
      const { width, squares } = pixels(letter);
      return (
        <svg key={i} viewBox={`${(width - 5) / 2} 0 5 5`} fill="currentColor">
          <path d={squares.map((p) => `M${p.x} ${p.y}h1v1h-1z`).join("")} />
        </svg>
      );
    })}
  </p>
);

/** The cabinet, then a row for each trophy in it. */
export async function Hall({ design }: { design: keyof typeof DESIGNS }) {
  const all = await getAchievements();
  const groups = GROUPS.map((g) => ({ ...g, items: all.filter((a) => a.shelf === g.shelf) }));
  return (
    <>
      <section className="hall">
        <h1 className="sr-only">Hall of Fame</h1>
        <SideWord word="HALL" />
        <Cabinet items={groups.flatMap((g) => g.items)} shelf={DESIGNS[design]} name={design} />
        <SideWord word="FAME" />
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
                      {a.photo && <Image src={a.photo} alt={a.photoAlt ?? ""} width={1200} height={900} sizes="(min-width: 64rem) 45vw, 90vw" className="hall-photo" />}
                      <span className="hall-spot">
                        <Image className="hall-cup" src={cupSrc(design, "wide", a.slug)} alt="" width={720} height={1000} sizes="18rem" />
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
