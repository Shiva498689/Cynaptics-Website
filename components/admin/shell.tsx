import Link from "next/link";
import type { ReactNode } from "react";
import { signOut } from "@/app/login/actions";
import { Logo } from "../brain-mark";

export const VIEWS = { overview: "Overview", leaderboard: "Leaderboard", submissions: "Submissions", settings: "Settings" } as const;
export type View = keyof typeof VIEWS;
export const viewOf = (value: unknown): View => (typeof value === "string" && value in VIEWS ? (value as View) : "overview");

/** The frame of the dashboard: its own navigation on the left, or on top on small screens. */
export function AdminShell({ email, home, round, children }: { email: string; home: string; round?: { title: string; base: string; view: View }; children: ReactNode }) {
  return (
    <div className="admin grid min-h-svh grid-cols-[minmax(0,1fr)] content-start bg-panel lg:content-stretch lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="dark bg-paper p-4 lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col lg:p-6">
        <Link href="/#home" aria-label="Cynaptics Club, back to the site"><Logo /></Link>
        <nav aria-label="Dashboard" className="admin-nav mt-4 lg:mt-9">
          <ul className="flex flex-wrap gap-1 lg:grid">
            <li><Link href={home} aria-current={round ? undefined : "page"}>All rounds</Link></li>
            {round && (
              <>
                <li className="px-3.5 pt-6 pb-1 font-semibold max-lg:hidden">{round.title}</li>
                {Object.entries(VIEWS).map(([id, label]) => (
                  <li key={id}><Link href={id === "overview" ? round.base : `${round.base}?view=${id}`} aria-current={round.view === id ? "page" : undefined}>{label}</Link></li>
                ))}
              </>
            )}
          </ul>
        </nav>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-5 text-sm max-lg:mt-3 lg:block">
          <p className="wrap-anywhere text-muted">{email}</p>
          <form action={signOut}><button type="submit" className="min-h-11 underline underline-offset-4">Sign out</button></form>
        </div>
      </aside>
      <div className="min-w-0 px-4 py-8 sm:px-8 lg:px-12 lg:py-10">{children}</div>
    </div>
  );
}
