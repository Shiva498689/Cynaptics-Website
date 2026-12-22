"use client";

import { useActionState } from "react";
import { editRound } from "@/app/admin/actions";
import type { inductions } from "@/db/schema";
import { METRICS } from "@/lib/score";

/** Makes a round, or edits the one given. */
export function RoundForm({ round, hasKey, demo }: { round?: typeof inductions.$inferSelect; hasKey?: boolean; demo?: boolean }) {
  const [reply, action, saving] = useActionState(editRound.bind(null, round?.slug ?? null), undefined);
  // The field wants Indian time without its zone: 2027-01-05T18:00.
  const closes = round?.closesAt ? new Date(round.closesAt.getTime() + 5.5 * 3600_000).toISOString().slice(0, 16) : "";
  return (
    <form action={action} key={round ? JSON.stringify([round.title, round.closesAt, round.metric, round.isOpen, round.dailyLimit]) : "new"} className="grid gap-5 sm:grid-cols-2">
      <label className="field sm:col-span-2">Title<input name="title" required maxLength={80} defaultValue={round?.title} /></label>
      <label className="field sm:col-span-2">One or two lines about it, shown to everyone<textarea name="summary" rows={2} required maxLength={400} defaultValue={round?.summary} /></label>
      <label className="field sm:col-span-2">Problem statement, in Markdown, shown after signing in<textarea name="statement" rows={10} className="font-mono text-sm" defaultValue={round?.statement} /></label>
      <label className="field">
        Scored by
        <select name="metric" defaultValue={round?.metric ?? "accuracy"}>{Object.entries(METRICS).map(([id, m]) => <option key={id} value={id}>{m.label}</option>)}</select>
      </label>
      <label className="field">Submissions a day<input type="number" name="dailyLimit" min={1} max={100} defaultValue={round?.dailyLimit ?? 5} /></label>
      <label className="field">Closes at, Indian time<input type="datetime-local" name="closesAt" defaultValue={closes} /></label>
      <label className="field">
        Answer key
        <input type="file" name="answers" accept=".csv,text/csv" />
        <small>{hasKey ? "There is one already. A new file replaces it and scores everything again." : "A CSV with the columns id and prediction. Students never see it."}</small>
      </label>
      <label className="flex min-h-11 items-center gap-3 sm:col-span-2"><input type="checkbox" name="isOpen" defaultChecked={round?.isOpen} className="size-5" />Open to students</label>
      <div className="flex flex-wrap items-center gap-5 sm:col-span-2">
        <button type="submit" className="button disabled:opacity-50" disabled={saving || demo}>{saving ? "Saving" : round ? "Save changes" : "Make the round"}</button>
        <p role="status">{reply?.text}</p>
      </div>
    </form>
  );
}
