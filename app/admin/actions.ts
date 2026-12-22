"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAnswers, getRound, rescore, saveAnswers, saveRound, setClubIssues } from "@/db/rounds";
import { MAX_BYTES, METRICS, readCsv, type Metric } from "@/lib/score";
import { requireAdmin } from "@/lib/session";
import type { Reply } from "../induction/[slug]/actions";

const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();
const refresh = (slug: string) => ["/induction", `/induction/${slug}`, "/admin", `/admin/${slug}`].forEach((p) => revalidatePath(p, "layout"));

/** Makes a round, or changes one. A new answer key or metric scores everything again. */
export async function editRound(was: string | null, _: Reply, form: FormData): Promise<Reply> {
  await requireAdmin();
  const title = text(form, "title");
  const slug = was ?? title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (!title || !slug) return { ok: false, text: "Give the round a title in English letters or numbers." };
  const before = await getRound(slug);
  if (!was && before) return { ok: false, text: "There is already a round with this title." };
  const metric = text(form, "metric") as Metric;
  if (!(metric in METRICS)) return { ok: false, text: "Choose how it is scored." };
  // The form's time is Indian time.
  const closes = text(form, "closesAt");
  const closesAt = closes ? new Date(`${closes}+05:30`) : null;
  if (closesAt && Number.isNaN(closesAt.getTime())) return { ok: false, text: "The closing time is not a date." };

  const file = form.get("answers");
  let answers: Record<string, string> | undefined;
  if (file instanceof File && file.size) {
    if (file.size > MAX_BYTES) return { ok: false, text: `The answer key is larger than ${MAX_BYTES / 1000} KB.` };
    const read = readCsv(await file.text());
    if (metric === "rmse" && [...read.values.values()].some((v) => !Number.isFinite(Number(v)))) read.issues.push({ by: "check", text: "RMSE needs answers that are numbers." });
    if (read.issues.length) return { ok: false, text: `Answer key: ${read.issues.map((i) => i.text).join(" ")}` };
    answers = Object.fromEntries(read.values);
  } else if (before && metric === "rmse" && before.metric !== "rmse") {
    const kept = await getAnswers(before.id);
    if (kept && Object.values(kept).some((v) => !Number.isFinite(Number(v)))) return { ok: false, text: "RMSE needs answers that are numbers. Upload a new answer key with it." };
  }
  await saveRound({
    slug, title, metric, closesAt,
    summary: text(form, "summary"), statement: String(form.get("statement") ?? ""), isOpen: form.get("isOpen") === "on",
    dailyLimit: Math.min(100, Math.max(1, Math.round(Number(text(form, "dailyLimit"))) || 5)),
    heldOn: before?.heldOn ?? new Date().toISOString().slice(0, 10),
  });
  const round = (await getRound(slug))!;
  if (answers) await saveAnswers(round.id, answers);
  if (answers || (before && before.metric !== metric)) await rescore(round);
  refresh(slug);
  if (!was) redirect(`/admin/${slug}`);
  return { ok: true, text: "Saved." };
}

export async function addIssue(slug: string, id: number, form: FormData) {
  await requireAdmin();
  const found = text(form, "issue").slice(0, 1000);
  if (found) await setClubIssues(id, (issues) => [...issues, { by: "club", text: found }]);
  refresh(slug);
}
export async function removeIssue(slug: string, id: number, found: string) {
  await requireAdmin();
  await setClubIssues(id, (issues) => {
    const at = issues.findIndex((i) => i.by === "club" && i.text === found);
    return issues.filter((_, i) => i !== at);
  });
  refresh(slug);
}
