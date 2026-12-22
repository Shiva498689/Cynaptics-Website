import type { Issue } from "@/db/schema";

/** How a round is scored, and whether a higher score is better. */
export const METRICS = {
  accuracy: { label: "Accuracy", higher: true },
  f1: { label: "Macro F1", higher: true },
  rmse: { label: "RMSE", higher: false },
} as const;
export type Metric = keyof typeof METRICS;

/** Largest file a student or the club can upload. */
export const MAX_BYTES = 500_000;
const check = (text: string): Issue => ({ by: "check", text });
const some = (ids: string[]) => ids.slice(0, 3).join(", ") + (ids.length > 3 ? ` and ${ids.length - 3} more` : "");

/** Reads a CSV with an `id` column and a `prediction` column, and says everything wrong with it. */
export function readCsv(text: string) {
  const issues: Issue[] = [];
  const values = new Map<string, string>();
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim());
  const cells = (l: string) => l.split(",").map((c) => c.trim().replace(/^"(.*)"$/, "$1"));
  const head = cells(lines[0] ?? "").map((c) => c.toLowerCase());
  const [id, prediction] = [head.indexOf("id"), head.indexOf("prediction")];
  if (id < 0 || prediction < 0) return { values, issues: [check('The first line must be the column names "id,prediction".')] };
  const twice: string[] = [];
  const empty: string[] = [];
  for (const line of lines.slice(1)) {
    const row = cells(line);
    const [key, value] = [row[id] ?? "", row[prediction] ?? ""];
    if (values.has(key)) twice.push(key);
    if (!key || !value) empty.push(key || "a row without an id");
    values.set(key, value);
  }
  if (!values.size) issues.push(check("The file has no rows under its column names."));
  if (twice.length) issues.push(check(`Ids that appear more than once: ${some(twice)}.`));
  if (empty.length) issues.push(check(`Rows with an empty id or prediction: ${some(empty)}.`));
  return { values, issues };
}

/** Checks a file against the answers and scores it. A file with anything wrong gets no score;
 *  without an answer key the file is only checked. */
export function judge(metric: Metric, text: string, answers?: Record<string, string>): { score: number | null; issues: Issue[] } {
  const { values, issues } = readCsv(text);
  if (metric === "rmse") {
    const words = [...values].filter(([, v]) => v && !Number.isFinite(Number(v))).map(([k]) => k);
    if (words.length) issues.push(check(`Predictions that are not numbers, for ids: ${some(words)}.`));
  }
  const truth = answers && new Map(Object.entries(answers));
  if (truth && values.size) {
    const missing = [...truth.keys()].filter((k) => !values.has(k));
    const extra = [...values.keys()].filter((k) => k && !truth.has(k));
    if (missing.length) issues.push(check(`Missing ids: ${some(missing)}.`));
    if (extra.length) issues.push(check(`Ids that are not in the test set: ${some(extra)}.`));
  }
  if (issues.length || !truth?.size) return { score: null, issues };

  const pairs = [...truth].map(([k, t]) => [t, values.get(k)!] as const);
  if (metric === "rmse") return { score: Math.sqrt(pairs.reduce((s, [t, p]) => s + (Number(t) - Number(p)) ** 2, 0) / pairs.length), issues };
  if (metric === "accuracy") return { score: pairs.filter(([t, p]) => t === p).length / pairs.length, issues };
  // The F1 of each class that is in the answers or the predictions, averaged.
  const classes = [...new Set(pairs.flat())];
  const f1 = classes.map((c) => {
    const hit = pairs.filter(([t, p]) => t === c && p === c).length;
    return (2 * hit) / (pairs.filter(([t]) => t === c).length + pairs.filter(([, p]) => p === c).length);
  });
  return { score: f1.reduce((a, b) => a + b, 0) / classes.length, issues };
}
