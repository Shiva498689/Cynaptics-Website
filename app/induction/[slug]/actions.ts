"use server";

import { revalidatePath } from "next/cache";
import { addSubmission, countRecent, getAnswers, getRound, phaseOf, saveEntry } from "@/db/rounds";
import { judge, MAX_BYTES } from "@/lib/score";
import { getUser } from "@/lib/session";

export type Reply = { ok: boolean; text: string } | undefined;
const words = (value: unknown, most: number) => String(value ?? "").trim().slice(0, most);

/** The signed-in student and the round, if it is taking submissions. */
async function taking(slug: string) {
  const user = await getUser();
  const round = user && (await getRound(slug));
  return round && phaseOf(round) === "open" ? { user, round } : undefined;
}

/** Keeps what a student has typed, so it is there when they come back on any device. */
export async function saveDraft(slug: string, draft: { codeUrl: string; note: string }) {
  const at = await taking(String(slug));
  if (at) await saveEntry(at.user.id, at.round.id, { codeUrl: words(draft?.codeUrl, 500), note: words(draft?.note, 2000) });
}

export async function submit(slug: string, _: Reply, form: FormData): Promise<Reply> {
  const at = await taking(slug);
  if (!at) return { ok: false, text: "This round is not taking submissions, or you have been signed out. Reload the page." };
  const { user, round } = at;
  const codeUrl = words(form.get("codeUrl"), 500);
  const note = words(form.get("note"), 2000);
  const file = form.get("file");
  await saveEntry(user.id, round.id, { codeUrl, note });

  if (codeUrl && !(URL.canParse(codeUrl) && new URL(codeUrl).protocol === "https:")) return { ok: false, text: "The code link must be a full address that starts with https://" };
  if (!(file instanceof File) || !file.size) return { ok: false, text: "Choose your predictions file first." };
  if (file.size > MAX_BYTES) return { ok: false, text: `The file is larger than ${MAX_BYTES / 1000} KB.` };
  if ((await countRecent(user.id, round.id)) >= round.dailyLimit) return { ok: false, text: `You have used all ${round.dailyLimit} submissions for these 24 hours.` };

  // Postgres text cannot hold a zero byte, which only a file that is not text has.
  const predictions = (await file.text()).replaceAll("\0", "");
  const { score, issues } = judge(round.metric, predictions, await getAnswers(round.id));
  await addSubmission({ userId: user.id, inductionId: round.id, codeUrl, note, fileName: words(file.name, 120) || "predictions.csv", predictions, score, issues });
  revalidatePath(`/induction/${round.slug}`, "layout");
  if (issues.length) return { ok: false, text: "We received your file, but it could not be scored. The reasons are listed under Your submissions." };
  return { ok: true, text: score === null ? "Received. It will be scored soon." : "Received and scored." };
}
