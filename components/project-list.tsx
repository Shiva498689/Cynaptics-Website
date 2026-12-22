"use client";

import { useState } from "react";
import type { Project } from "@/db/queries";
import { LinkRow } from "./ui";

const KINDS = [
  { id: "all", label: "All" },
  { id: "industry", label: "In use" },
  { id: "competition", label: "Inter IIT" },
  { id: "club", label: "Club builds" },
] as const;

export function ProjectList({ projects }: { projects: Project[] }) {
  const [kind, setKind] = useState<(typeof KINDS)[number]["id"]>("all");
  const shown = projects.filter((p) => kind === "all" || p.kind === kind);
  return (
    <>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter projects">
        {KINDS.map((k) => (
          <button key={k.id} type="button" aria-pressed={kind === k.id} onClick={() => setKind(k.id)}
            className="min-h-11 rounded-sm border border-line px-4 text-muted transition-colors hover:text-ink aria-pressed:border-blue aria-pressed:bg-blue aria-pressed:font-semibold aria-pressed:text-ink">
            {k.label}
          </button>
        ))}
      </div>
      <p className="sr-only" role="status">{shown.length} projects shown</p>
      <ul className="mt-10 border-t border-line">
        {shown.map((p) => (
          <li key={p.slug} className="grid gap-x-12 gap-y-3 border-b border-line py-8 md:grid-cols-[1fr_1.5fr] lg:grid-cols-[1fr_1.4fr_0.7fr]">
            <div>
              <h2 className="text-heading">{p.title}</h2>
              <p className="mt-1 text-muted">{p.context}, {p.year}</p>
            </div>
            <div className="max-w-[60ch]">
              <p>{p.summary}</p>
              {p.outcome && <p className="mt-3 text-deep">{p.outcome}</p>}
            </div>
            <div className="md:col-start-2 lg:col-start-3 lg:justify-self-end"><LinkRow links={p.links} subject={p.title} /></div>
          </li>
        ))}
      </ul>
    </>
  );
}
