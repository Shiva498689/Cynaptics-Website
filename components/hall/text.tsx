import type { Achievement } from "@/db/queries";
import { LinkRow } from "../ui";

/** The trophy cut out of the cabinet's own picture: the one that comes out is the one that stood there. */
export const cupSrc = (name: string, layout: string, slug: string) => `/${name}/${layout}-cup-${slug}.webp`;

/** The meet or the company that set the problem, and the year: "Adobe - 2025". */
export const heldYear = (a: Achievement) => a.heldOn.slice(0, 4);

/** Everything said about one trophy. */
export function TrophyText({ item, as: Heading = "h3", id }: { item: Achievement; as?: "h2" | "h3"; id?: string }) {
  const facts = [
    ["The problem", item.problem],
    [item.shelf === "meet" ? "Medals" : "The result", item.result],
    ["Team", item.team.join(", ")],
  ].filter(([, text]) => text);
  return (
    <>
      <p className="hall-occasion">{[item.shelf === "meet" ? item.host : item.event, item.dateLabel].filter(Boolean).join(", ")}</p>
      <Heading id={id} className="mt-2 display text-title">{item.label} - {heldYear(item)}</Heading>
      <p className="hall-placing">{item.placing}</p>
      <p className="mt-5 max-w-[52ch] text-lead">{item.summary}</p>
      <dl className="hall-facts">
        {facts.map(([name, text]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4">
        <LinkRow links={[...item.links, ...(!item.sourceUrl || item.links.some((l) => l.href === item.sourceUrl) ? [] : [{ label: "Source", href: item.sourceUrl }])]} subject={item.label} />
      </div>
    </>
  );
}
