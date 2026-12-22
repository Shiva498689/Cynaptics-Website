import type { ReactNode } from "react";
import type { Link as LinkItem } from "@/db/schema";

export function PageIntro({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="shell grid gap-6 pt-16 pb-14 md:pt-24 md:pb-20 lg:grid-cols-[1.1fr_1fr] lg:items-end lg:gap-16">
      <h1 className="display text-display">{title}</h1>
      <div className="max-w-[56ch] text-lead text-muted">{children}</div>
    </div>
  );
}

/** A page that has nothing on it yet. */
export function ComingSoon({ title }: { title: string }) {
  return (
    <section className="shell grid min-h-[calc(100svh-4.5rem)] place-content-center text-center">
      <h1 className="display text-display">{title}</h1>
      <p className="mt-5 text-lead text-muted">Coming soon</p>
    </section>
  );
}

export function LinkRow({ links, subject }: { links: LinkItem[]; subject?: string }) {
  if (links.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-x-6 gap-y-1">
      {links.map((l) => (
        <li key={l.href}>
          <a href={l.href} className="link inline-block py-1.5 font-medium">
            {l.label}
            {subject && <span className="sr-only">: {subject}</span>}
          </a>
        </li>
      ))}
    </ul>
  );
}
