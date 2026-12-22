import type { Metadata } from "next";
import { LinkRow, PageIntro } from "@/components/ui";
import { getRoadmaps } from "@/db/queries";

export const metadata: Metadata = { title: "Roadmaps", description: "A guided path into AI and machine learning, with exercises and resources." };
export const revalidate = 60;

export default async function Roadmaps() {
  const roadmaps = await getRoadmaps();
  return (
    <>
      <PageIntro title="Roadmaps"><p>Learning paths put together by members. Each level has something to study and something to build.</p></PageIntro>
      {roadmaps.map((r) => (
        <section key={r.slug} aria-labelledby={r.slug} className="shell pb-28">
          <div className="grid gap-5 border-t border-line pt-10 lg:grid-cols-2 lg:gap-20">
            <h2 id={r.slug} className="text-title">{r.title}</h2>
            <p className="max-w-[58ch] text-lead text-muted">{r.summary}</p>
          </div>
          <ol className="mt-14">
            {r.steps.map((s, i) => (
              <li key={s.title} className="grid grid-cols-[2.75rem_1fr] gap-x-5 sm:grid-cols-[3.5rem_1fr] sm:gap-x-8">
                <div className="flex flex-col items-center" aria-hidden="true">
                  <span className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-blue text-lg font-semibold text-deep">{i + 1}</span>
                  <span className="w-0.5 grow bg-blue" />
                </div>
                <div className="grid gap-x-16 gap-y-5 pb-14 lg:grid-cols-[1fr_1.3fr]">
                  <div>
                    <h3 className="pt-1.5 text-heading"><span className="sr-only">Level {i + 1}: </span>{s.title}</h3>
                    <p className="mt-2 text-muted">{s.covers}</p>
                  </div>
                  <div className="max-w-[60ch] lg:pt-1.5">
                    <p>{s.summary}</p>
                    {s.build && <p className="mt-3 text-muted"><strong className="font-semibold text-ink">Build: </strong>{s.build}</p>}
                    <div className="mt-3"><LinkRow links={s.resources} /></div>
                  </div>
                </div>
              </li>
            ))}
          </ol>
          {r.branches.length > 0 && (
            <div className="border-t-2 border-blue pt-10">
              <h3 className="text-heading">Then choose a direction</h3>
              <ul className="mt-8 grid gap-12 md:grid-cols-3">
                {r.branches.map((b) => (
                  <li key={b.title}>
                    <h4 className="text-xl font-medium">{b.title}</h4>
                    <p className="mt-1 text-muted">{b.covers}</p>
                    <p className="mt-4">{b.summary}</p>
                    <div className="mt-3"><LinkRow links={b.resources} /></div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      ))}
    </>
  );
}
