import type { ReactNode } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import Link from "next/link";
import { signOut } from "@/app/login/actions";
import type { OwnSubmission, phaseOf, Round, Standing } from "@/db/rounds";
import { formatTime } from "@/lib/format";
import { METRICS } from "@/lib/score";
import { LinkRow } from "../ui";
import { Leaderboard } from "./leaderboard";
import { IssueList, ScoreMark } from "./result";
import { SubmitForm } from "./submit-form";

export const STUDENT_VIEWS = { problem: "Problem statement", leaderboard: "Leaderboard", submissions: "Submissions" } as const;
export type StudentView = "welcome" | keyof typeof STUDENT_VIEWS;

type Props = {
  view: StudentView; round: Round; phase: ReturnType<typeof phaseOf>; name: string; saved: { codeUrl: string; note: string }; own: OwnSubmission[]; standings: Standing[]; left: number;
  /** Shown with made-up data: nothing is sent or saved. */
  demo?: boolean;
};

/** One round as a signed-in student sees it: a welcome, then a page each for the problem, the live
 *  leaderboard and their own submissions. */
export function Challenge(props: Props) {
  const { view, round, phase, name, demo } = props;
  const href = (to: StudentView) => demo ? `/preview/student${to === "welcome" ? "" : `?view=${to}`}` : `/induction/${round.slug}${to === "welcome" ? "" : `/${to}`}`;
  const account = (
    <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2">
      <p>Signed in as {name}</p>
      <form action={signOut}><button type="submit" className="min-h-11 font-medium underline underline-offset-4">Sign out</button></form>
    </div>
  );
  if (view === "welcome") return <Welcome {...props} href={href} account={account} />;
  return (
    <>
      <div className="grid-lines bg-blue">
        <div className="shell pt-6">
          {account}
          <p className="mt-5 display text-title"><Link href={href("welcome")}>{round.title}</Link></p>
          <p className="mt-1">{deadline(round, phase)}</p>
          <nav aria-label="Induction round" className="mt-6">
            <ul className="flex sm:gap-1">
              {(Object.keys(STUDENT_VIEWS) as (keyof typeof STUDENT_VIEWS)[]).map((id) => (
                <li key={id} className="flex"><Link href={href(id)} aria-current={view === id ? "page" : undefined} className="flex min-h-12 items-center rounded-t-lg px-2.5 py-2 text-sm font-medium hover:bg-paper/35 aria-[current=page]:bg-paper sm:px-6 sm:text-base">{STUDENT_VIEWS[id]}</Link></li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
      {view === "problem" ? <Problem round={round} next={href("submissions")} /> : view === "leaderboard" ? <Board {...props} /> : <Submissions {...props} />}
    </>
  );
}

const deadline = (round: Round, phase: Props["phase"]) =>
  phase === "draft" ? "Draft. Only admins can see this page." : phase === "closed" ? `Closed on ${formatTime(round.closesAt!)}` : round.closesAt ? `Closes on ${formatTime(round.closesAt)}` : "Open now";

function Welcome({ round, phase, name, own, standings, left, href, account }: Props & { href: (to: StudentView) => string; account: ReactNode }) {
  const you = standings.find((s) => s.you);
  const cards = [
    ["problem", "What to build, the data you get and the file to hand in."],
    ["leaderboard", you ? `You are ${you.place} of ${standings.length} with ${you.score.toFixed(4)}.` : phase === "closed" ? "See how the round ended." : "Everyone's best score, live."],
    ["submissions", phase !== "open" ? "The files you sent and what we found in them." : own.length ? `You have sent ${own.length}. ${left} left for these 24 hours.` : `Send your predictions here. You have ${left} submissions for these 24 hours.`],
  ] as const;
  return (
    <section className="grid-lines bg-blue">
      <div className="shell pt-6 pb-16 lg:pb-24">
        {account}
        <h1 className="mt-10 max-w-[18ch] display text-display lg:mt-16">Welcome to the Cynaptics inductions</h1>
        <p className="mt-6 max-w-[58ch] text-lead">
          Hi {name.split(" ")[0]}, good to have you here. You join the club by working on a problem. We look at how you think and what you learned, more than what you already knew.
        </p>
        <div className="mt-10 border-t border-ink/25 pt-6">
          <h2 className="text-heading font-semibold">{round.title}</h2>
          <p className="mt-2 max-w-[60ch]">{round.summary}</p>
          <p className="mt-2 font-semibold">{deadline(round, phase)}</p>
        </div>
        <ul className="mt-8 grid gap-4 md:grid-cols-3">
          {cards.map(([id, text]) => (
            <li key={id} className="flex">
              <Link href={href(id)} className="group w-full rounded-xl bg-paper p-6">
                <span className="block display text-heading underline-offset-8 group-hover:underline">{STUDENT_VIEWS[id]}</span>
                <span className="mt-3 block max-w-[44ch] text-muted">{text}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Problem({ round, next }: { round: Round; next: string }) {
  return (
    <div className="shell py-14">
      <h1 className="display text-title">Problem statement</h1>
      <div className="prose mt-6"><Markdown remarkPlugins={[remarkGfm]}>{round.statement || "The problem statement will appear here."}</Markdown></div>
      <div className="mt-6"><LinkRow links={round.links} /></div>
      <p className="mt-10"><Link href={next} className="button">Go to submissions</Link></p>
    </div>
  );
}

function Facts({ phase, own, standings, left }: Props) {
  const you = standings.find((s) => s.you);
  const facts = [
    ["Your place", you ? `${you.place} of ${standings.length}` : "None yet"],
    ["Your best score", you ? you.score.toFixed(4) : "None yet"],
    ["Your submissions", own.length],
    ["Left for these 24 hours", phase === "open" ? left : 0],
  ];
  return (
    <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-4">
      {facts.map(([label, value]) => (
        <div key={label} className="bg-paper p-4 sm:p-5">
          <dt className="text-sm text-muted">{label}</dt>
          <dd className="mt-1 display text-heading">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Board(props: Props) {
  const { round, phase, standings, demo } = props;
  const metric = METRICS[round.metric];
  return (
    <section aria-labelledby="board" className="shell py-14">
      <h1 id="board" className="display text-title">Leaderboard</h1>
      <p className="mt-3">{metric.label}. {metric.higher ? "Higher" : "Lower"} is better.</p>
      <Facts {...props} />
      <div className="mt-8"><Leaderboard slug={round.slug} first={standings} live={phase === "open"} demo={demo} /></div>
    </section>
  );
}

function Submissions(props: Props) {
  const { round, phase, saved, own, left, demo } = props;
  return (
      <div className="shell py-14">
        <h1 className="display text-title">Submissions</h1>
        <Facts {...props} />
        <div className="mt-12 grid gap-x-16 gap-y-12 lg:grid-cols-2">
          <section aria-labelledby="submit">
            <h2 id="submit" className="mb-6 display text-heading">Send a file</h2>
            {phase === "open" ? <SubmitForm slug={round.slug} saved={saved} left={left} demo={demo} /> : <p>This round is not taking submissions.</p>}
          </section>
          <section aria-labelledby="own">
            <h2 id="own" className="mb-6 display text-heading">What you sent</h2>
            {own.length === 0 && <p className="text-muted">Nothing yet. Your files, their scores and any problems we find in them will be listed here.</p>}
            <ul>
              {own.map((s) => (
                <li key={s.id} className="border-t border-line py-4">
                  <div className="flex justify-between gap-5">
                    <p className="min-w-0 font-medium wrap-anywhere">{s.fileName}</p>
                    <ScoreMark score={s.score} issues={s.issues} />
                  </div>
                  <p className="text-sm text-muted">{formatTime(s.createdAt)}</p>
                  <IssueList issues={s.issues} />
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
  );
}
