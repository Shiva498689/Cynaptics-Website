import type { ReactNode } from "react";
import type { Issue } from "@/db/schema";

export const ScoreMark = ({ score, issues }: { score: number | null; issues: Issue[] }) => (
  <p className="shrink-0 font-mono font-bold tabular-nums">{score !== null ? score.toFixed(4) : issues.some((i) => i.by === "check") ? "Not scored" : "Waiting"}</p>
);

/** What is wrong with a submission; `after` can add something to each line. */
export function IssueList({ issues, after }: { issues: Issue[]; after?: (issue: Issue, at: number) => ReactNode }) {
  if (!issues.length) return null;
  return (
    <ul className="mt-2 grid gap-1.5">
      {issues.map((issue, i) => (
        <li key={i} className="border-l-2 border-blue pl-3 wrap-anywhere">
          {issue.by === "club" && <strong>From the club: </strong>}
          {issue.text}
          {after?.(issue, i)}
        </li>
      ))}
    </ul>
  );
}
