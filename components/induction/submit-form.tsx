"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { saveDraft, submit } from "@/app/induction/[slug]/actions";

/** The code link and the note are saved as they are typed; the file goes with Submit. */
export function SubmitForm({ slug, saved, left, demo }: { slug: string; saved: { codeUrl: string; note: string }; left: number; demo?: boolean }) {
  const [draft, setDraft] = useState(saved);
  const [state, setState] = useState<"" | "Saving" | "Saved">("");
  const [reply, action, sending] = useActionState(submit.bind(null, slug), undefined);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const change = (part: Partial<typeof draft>) => {
    const next = { ...draft, ...part };
    setDraft(next);
    if (demo) return;
    setState("Saving");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => saveDraft(slug, next).then(() => setState("Saved"), () => setState("")), 700);
  };
  return (
    <form action={action} className="grid gap-5">
      <label className="field">
        Predictions file
        <input type="file" name="file" accept=".csv,text/csv" required />
        <small>A CSV with the columns id and prediction, up to 500 KB.</small>
      </label>
      <label className="field">
        Link to your code
        <input type="url" name="codeUrl" value={draft.codeUrl} onChange={(e) => change({ codeUrl: e.target.value })} placeholder="https://github.com/..." maxLength={500} />
      </label>
      <label className="field">
        What did you try?
        <textarea name="note" rows={4} value={draft.note} onChange={(e) => change({ note: e.target.value })} maxLength={2000} />
      </label>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <button type="submit" className="button disabled:opacity-50" disabled={sending || left === 0 || demo}>{sending ? "Checking" : "Submit"}</button>
        <p className="text-sm text-muted">
          {left} {left === 1 ? "submission" : "submissions"} left for these 24 hours{state && `. ${state}`}
        </p>
      </div>
      <p role="status" className={reply ? `border-l-4 px-4 py-3 bg-panel ${reply.ok ? "border-blue" : "border-ink"}` : "sr-only"}>{reply?.text}</p>
    </form>
  );
}
