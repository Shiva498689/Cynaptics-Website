"use client";

import Image from "next/image";
import { useState } from "react";
import type { Project } from "@/db/queries";
import { LinkRow } from "./ui";

const KINDS = [
  { id: "all", label: "All" },
  { id: "inter-iit", label: "Inter IIT" },
  { id: "own", label: "Personal and club" },
] as const;

/** One project to a band, white and blue in turn: what it is on the left, a picture on the right. */
export function ProjectList({ projects }: { projects: Project[] }) {
  const [kind, setKind] = useState<(typeof KINDS)[number]["id"]>("all");
  const shown = projects.filter((p) => kind === "all" || (p.kind === "competition") === (kind === "inter-iit"));
  return (
    <>
      <div className="shell flex flex-wrap items-center gap-2 pb-10" role="group" aria-label="Show">
        {KINDS.map((k) => (
          <button key={k.id} type="button" aria-pressed={kind === k.id} onClick={() => setKind(k.id)}
            className="min-h-11 rounded-full border border-ink/30 px-5 font-medium transition-colors hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper">
            {k.label}
          </button>
        ))}
        <p className="ml-2 text-muted" role="status">{shown.length} projects</p>
      </div>
      <ul>
        {shown.map((p, i) => (
          <li key={p.slug} className="project">
            <div className="shell grid items-center gap-x-16 gap-y-8 py-14 lg:grid-cols-[1fr_1.05fr] lg:py-20">
              <div>
                <h2 className="display text-title">{p.title}</h2>
                <p className="mt-3 font-medium">{p.context}, {p.year}</p>
                <p className="mt-5 max-w-[54ch] text-lead">{p.summary}</p>
                {p.outcome && <p className="mt-4 max-w-[54ch] font-semibold">{p.outcome}</p>}
                <div className="mt-5"><LinkRow links={p.links} subject={p.title} /></div>
              </div>
              {p.photo && (
                <div className="project-picture">
                  <Image src={p.photo} alt={p.photoAlt ?? ""} fill quality={90} sizes="(min-width: 98rem) 42rem, (min-width: 64rem) 45vw, 90vw" loading={i < 2 ? "eager" : "lazy"} className="object-cover" />
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
