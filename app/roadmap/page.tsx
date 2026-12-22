import type { Metadata } from "next";
import { Roadmap } from "@/components/roadmap";
import { BRANCHES, LEVELS } from "@/lib/roadmap";

export const metadata: Metadata = { title: "Roadmap", description: "Learn machine learning from zero: a step-by-step path from your first line of Python to training your own networks, with our opinion of each resource." };

export default function RoadmapPage() {
  return (
    <>
      <Roadmap
        intro={
          <div className="shell">
            <h1 className="display text-display">Machine learning, from zero</h1>
            <p className="mt-3 max-w-[78ch] text-lead sm:mt-4">Five levels, then one direction of your choice. Pick a step on the map to see what to do. If you already know a level, try its project and move on.</p>
          </div>
        }
      />
      <section aria-labelledby="resources" className="border-t border-line bg-panel">
        <div className="shell py-16 lg:py-24">
          <h2 id="resources" className="display text-title">Resources, and what we think of them</h2>
          <p className="mt-4 max-w-[60ch] text-lead">Pick one per level and finish it. Collecting courses feels like progress and isn't. The first one listed is where we would start.</p>
          {[...LEVELS, ...BRANCHES].map((s) => (
            <section key={s.id} aria-labelledby={`resources-${s.id}`} className="mt-12 grid gap-x-16 gap-y-5 border-t border-ink/25 pt-8 lg:grid-cols-[1fr_3fr]">
              <h3 id={`resources-${s.id}`} className="text-heading font-semibold">{s.title}</h3>
              <ul className="grid gap-8">
                {s.resources.map((r) => (
                  <li key={r.label} className="grid gap-x-12 gap-y-2 md:grid-cols-[1fr_1.4fr]">
                    <div>
                      <a href={r.href} className="link font-medium">{r.label}</a>
                      <p className="mt-1 text-sm text-muted">{r.kind}</p>
                    </div>
                    <div className="max-w-[60ch]">
                      <p>{r.opinion}</p>
                      <p className="mt-1.5 text-muted"><strong className="font-semibold text-ink">Focus on: </strong>{r.focus}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </section>
    </>
  );
}
