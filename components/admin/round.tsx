import Link from "next/link";
import type { ReactNode } from "react";
import { addIssue, removeIssue } from "@/app/admin/actions";
import { phaseOf, type Ranked, type Round, type Submission } from "@/db/rounds";
import { formatTime } from "@/lib/format";
import { METRICS } from "@/lib/score";
import { IssueList, ScoreMark } from "../induction/result";
import { RoundForm } from "../induction/round-form";
import { VIEWS, type View } from "./shell";

type Props = {
  round: Round; board: Ranked[]; submissions: Submission[]; students: number; hasKey: boolean; view: View; base: string;
  /** Which submissions to list: a student's, or only those with something wrong or without a score. */
  student?: string; show?: string;
  /** Shown with made-up data: nothing can be changed. */
  demo?: boolean;
};

const Card = ({ title, more, children }: { title: string; more?: ReactNode; children: ReactNode }) => (
  <section className="min-w-0 rounded-xl bg-paper">
    <div className="flex items-baseline justify-between gap-4 px-4 pt-4 pb-1"><h2 className="text-lg font-semibold">{title}</h2>{more}</div>
    <div className="overflow-x-auto">{children}</div>
  </section>
);

function Board({ rows, base }: { rows: Ranked[]; base: string }) {
  if (!rows.length) return <p className="px-4 pt-2 pb-5 text-muted">No scored submissions yet.</p>;
  return (
    <table className="admin-table">
      <thead><tr><th>Place</th><th>Student</th><th className="num">Best score</th><th className="num extra">Scored tries</th><th className="extra">Last scored</th></tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.userId}>
            <td>{r.place}</td>
            <td><Link href={`${base}?view=submissions&student=${r.userId}`} className="link font-medium">{r.name}</Link><br /><span className="text-sm text-muted">{r.email}</span></td>
            <td className="num font-bold">{r.score.toFixed(4)}</td>
            <td className="num extra">{r.tries}</td>
            <td className="extra whitespace-nowrap">{formatTime(r.last)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function SubmissionList({ list, slug, base, demo }: { list: Submission[]; slug: string; base: string; demo?: boolean }) {
  if (!list.length) return <p className="rounded-xl bg-paper p-5 text-muted">Nothing here.</p>;
  return (
    <ul className="grid gap-3">
      {list.map((s) => (
        <li key={s.id} className="grid gap-x-10 gap-y-4 rounded-xl bg-paper p-5 xl:grid-cols-[1fr_1.3fr]">
          <div className="min-w-0">
            <div className="flex justify-between gap-5"><h3 className="text-lg font-semibold"><Link href={`${base}?view=submissions&student=${s.userId}`}>{s.name}</Link></h3><ScoreMark score={s.score} issues={s.issues} /></div>
            <p className="text-sm text-muted wrap-anywhere">{s.email}<br />{formatTime(s.createdAt)}, {s.fileName}</p>
            {s.note && <p className="mt-2 whitespace-pre-line wrap-anywhere">{s.note}</p>}
            <p className="mt-2 flex flex-wrap gap-x-5">
              <a href={demo ? undefined : `${base}/file/${s.id}`} className="link" download>Download file</a>
              {s.codeUrl && <a href={s.codeUrl} className="link" rel="noreferrer" target="_blank">Open code</a>}
            </p>
          </div>
          <div>
            <h4 className="font-medium">Issues</h4>
            {s.issues.length === 0 && <p className="text-muted">None found.</p>}
            <IssueList issues={s.issues} after={(i) => i.by === "club" && <form action={removeIssue.bind(null, slug, s.id, i.text)} className="inline"><button type="submit" disabled={demo} className="link ml-3 text-sm">Remove</button></form>} />
            <form action={addIssue.bind(null, slug, s.id)} className="mt-3 flex items-end gap-3">
              <label className="field grow">Tell the student about an issue<input name="issue" required maxLength={1000} /></label>
              <button type="submit" disabled={demo} className="button disabled:opacity-50">Send</button>
            </form>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** One round in the dashboard, in four views. */
export function RoundDashboard({ round, board, submissions: all, students, hasKey, view, base, student, show, demo }: Props) {
  const metric = METRICS[round.metric];
  const flawed = all.filter((s) => s.issues.length > 0);
  const unscored = all.filter((s) => s.score === null);
  const phase = { draft: "Not open to students", open: "Open", closed: "Closed" }[phaseOf(round)];
  const top = <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
    <div>
      <p className="text-muted">{round.title}. {phase}{round.closesAt && `, ${phaseOf(round) === "closed" ? "since" : "until"} ${formatTime(round.closesAt)}`}</p>
      <h1 className="display text-title">{VIEWS[view]}</h1>
    </div>
    <Link href={demo ? "/preview/student" : `/induction/${round.slug}`} className="link">See what students see</Link>
  </div>;

  if (view === "settings") return <>{top}<div className="mt-7 max-w-4xl rounded-xl bg-paper p-5 sm:p-7"><RoundForm round={round} hasKey={hasKey} demo={demo} /></div></>;
  if (view === "leaderboard") return <>{top}<p className="mt-2 mb-6">{metric.label}. {metric.higher ? "Higher" : "Lower"} is better. Choose a name to see that student's submissions.</p><Card title={`${board.length} on the board`}><Board rows={board} base={base} /></Card></>;
  if (view === "submissions") {
    const list = (show === "issues" ? flawed : show === "unscored" ? unscored : all).filter((s) => !student || s.userId === student);
    const link = (id: string, label: string, n: number) => <li><Link href={`${base}?view=submissions${id && `&show=${id}`}`} aria-current={!student && (show ?? "") === id ? "page" : undefined} className="block min-h-11 rounded-full border border-ink/25 px-4 py-2 aria-[current=page]:border-ink aria-[current=page]:bg-ink aria-[current=page]:text-paper">{label} ({n})</Link></li>;
    return (
      <>
        {top}
        <ul className="mt-6 mb-5 flex flex-wrap items-center gap-2">
          {link("", "All", all.length)}{link("issues", "With issues", flawed.length)}{link("unscored", "Not scored", unscored.length)}
          {student && <li className="px-2">Only {list[0]?.name ?? "this student"}</li>}
        </ul>
        <SubmissionList list={list} slug={round.slug} base={base} demo={demo} />
      </>
    );
  }
  const sent = new Set(all.map((s) => s.userId)).size;
  const tiles = [["Students who opened it", students], ["Students who submitted", sent], ["Submissions", all.length], ["With issues", flawed.length], ["Best score", board[0]?.score.toFixed(4) ?? "None yet"]];
  const more = (id: View) => <Link href={`${base}?view=${id}`} className="link">See all</Link>;
  return (
    <>
      {top}
      {!hasKey && <p className="mt-6 rounded-xl border-l-4 border-ink bg-paper px-5 py-4">There is no answer key yet, so files are checked but not scored. Add it in Settings.</p>}
      <dl className="mt-7 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {tiles.map(([label, value]) => <div key={label} className="rounded-xl bg-paper p-4 last:max-md:col-span-2"><dt className="text-sm text-muted">{label}</dt><dd className="mt-1 display text-title">{value}</dd></div>)}
      </dl>
      <div className="mt-3 grid items-start gap-3 2xl:grid-cols-2">
        <Card title="Top of the leaderboard" more={more("leaderboard")}><Board rows={board.slice(0, 5)} base={base} /></Card>
        <Card title="Latest submissions" more={more("submissions")}>
          {all.length === 0 ? <p className="px-4 pt-2 pb-5 text-muted">Nothing yet.</p> : (
            <table className="admin-table">
              <thead><tr><th>Student</th><th className="extra">Sent</th><th>Issues</th><th className="num">Score</th></tr></thead>
              <tbody>
                {all.slice(0, 6).map((s) => (
                  <tr key={s.id}>
                    <td><Link href={`${base}?view=submissions&student=${s.userId}`} className="link font-medium">{s.name}</Link></td>
                    <td className="extra whitespace-nowrap">{formatTime(s.createdAt)}</td>
                    <td>{s.issues.length ? `${s.issues[0].text}${s.issues.length > 1 ? ` And ${s.issues.length - 1} more.` : ""}` : "None"}</td>
                    <td className="num"><ScoreMark score={s.score} issues={s.issues} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>
    </>
  );
}
