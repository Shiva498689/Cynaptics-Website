import "server-only";
import { and, asc, count, desc, eq, gt, isNotNull, sql } from "drizzle-orm";
import { judge, METRICS } from "@/lib/score";
import { db } from "./index";
import { answerKeys, entries, inductions, submissions, users, type Issue } from "./schema";

export type Round = typeof inductions.$inferSelect;
/** A round is a draft until it opens, and stays readable once its closing time has passed. */
export function phaseOf(r: Pick<Round, "isOpen" | "closesAt">) {
  if (r.closesAt && r.closesAt <= new Date()) return "closed";
  return r.isOpen ? "open" : "draft";
}

export async function getRound(slug: string) {
  const [round] = await db.select().from(inductions).where(eq(inductions.slug, slug));
  return round as Round | undefined;
}
export const getRounds = () =>
  db
    .select({ round: inductions, students: sql<number>`(select count(*)::int from ${entries} where ${entries.inductionId} = ${inductions.id})`, sent: sql<number>`(select count(*)::int from ${submissions} where ${submissions.inductionId} = ${inductions.id})` })
    .from(inductions)
    .orderBy(desc(inductions.heldOn), desc(inductions.id));
/** The round students can take part in now. */
export async function getOpenRound() {
  const open = await db.select().from(inductions).where(eq(inductions.isOpen, true)).orderBy(desc(inductions.heldOn));
  return open.find((r) => phaseOf(r) === "open");
}

/** Opens a student's place in a round the first time they visit, and returns what they had saved. */
export async function getEntry(userId: string, inductionId: number) {
  await db.insert(entries).values({ userId, inductionId }).onConflictDoNothing();
  const [entry] = await db.select().from(entries).where(and(eq(entries.userId, userId), eq(entries.inductionId, inductionId)));
  return entry;
}
export const saveEntry = (userId: string, inductionId: number, draft: { codeUrl: string; note: string }) =>
  db.insert(entries).values({ userId, inductionId, ...draft }).onConflictDoUpdate({ target: [entries.userId, entries.inductionId], set: { ...draft, updatedAt: new Date() } });

export type Standing = { place: number; name: string; score: number; tries: number; you: boolean };
export type Ranked = Omit<Standing, "you"> & { userId: string; email: string; last: Date };
/** Everyone's best score, for the club; between equal scores the earlier one leads. */
export async function getBoard(round: Round): Promise<Ranked[]> {
  const order = METRICS[round.metric].higher ? desc : asc;
  const scored = and(eq(submissions.inductionId, round.id), isNotNull(submissions.score));
  const best = db
    .selectDistinctOn([submissions.userId], { userId: submissions.userId, score: submissions.score, createdAt: submissions.createdAt, tries: sql<number>`(count(*) over (partition by ${submissions.userId}))::int`.as("tries"), last: sql`max(${submissions.createdAt}) over (partition by ${submissions.userId})`.mapWith(submissions.createdAt).as("last") })
    .from(submissions)
    .where(scored)
    .orderBy(submissions.userId, order(submissions.score), asc(submissions.createdAt))
    .as("best");
  const rows = await db.select({ userId: best.userId, name: users.name, email: users.email, score: best.score, tries: best.tries, last: best.last }).from(best).innerJoin(users, eq(users.id, best.userId)).orderBy(order(best.score), asc(best.createdAt));
  return rows.map((r, i) => ({ ...r, place: i + 1, score: r.score! }));
}
/** The same for a student: names only, and which one is theirs. */
export const getStandings = async (round: Round, userId: string): Promise<Standing[]> =>
  (await getBoard(round)).map(({ place, name, score, tries, userId: of }) => ({ place, name, score, tries, you: of === userId }));

const listed = { id: submissions.id, codeUrl: submissions.codeUrl, note: submissions.note, fileName: submissions.fileName, score: submissions.score, issues: submissions.issues, createdAt: submissions.createdAt };
export const getOwnSubmissions = (userId: string, inductionId: number) =>
  db.select(listed).from(submissions).where(and(eq(submissions.userId, userId), eq(submissions.inductionId, inductionId))).orderBy(desc(submissions.id));
export const getSubmissions = (inductionId: number) =>
  db.select({ ...listed, userId: submissions.userId, name: users.name, email: users.email }).from(submissions).innerJoin(users, eq(users.id, submissions.userId)).where(eq(submissions.inductionId, inductionId)).orderBy(desc(submissions.id));
export type OwnSubmission = Awaited<ReturnType<typeof getOwnSubmissions>>[number];
export type Submission = Awaited<ReturnType<typeof getSubmissions>>[number];
export async function getFile(id: number, inductionId: number) {
  const [file] = await db.select({ fileName: submissions.fileName, predictions: submissions.predictions }).from(submissions).where(and(eq(submissions.id, id), eq(submissions.inductionId, inductionId)));
  return file;
}
export async function countStudents(inductionId: number) {
  const [{ n }] = await db.select({ n: count() }).from(entries).where(eq(entries.inductionId, inductionId));
  return n;
}
export async function countRecent(userId: string, inductionId: number) {
  const since = new Date(Date.now() - 24 * 3600_000);
  const [{ n }] = await db.select({ n: count() }).from(submissions).where(and(eq(submissions.userId, userId), eq(submissions.inductionId, inductionId), gt(submissions.createdAt, since)));
  return n;
}

export async function getAnswers(inductionId: number) {
  const [key] = await db.select().from(answerKeys).where(eq(answerKeys.inductionId, inductionId));
  return key?.answers;
}
export const addSubmission = (row: typeof submissions.$inferInsert) => db.insert(submissions).values(row);

/** Scores every submission of a round again, after its answers or its metric change. */
export async function rescore(round: Round) {
  const answers = await getAnswers(round.id);
  const all = await db.select({ id: submissions.id }).from(submissions).where(eq(submissions.inductionId, round.id));
  for (const { id } of all) {
    const [s] = await db.select({ predictions: submissions.predictions, issues: submissions.issues }).from(submissions).where(eq(submissions.id, id));
    const { score, issues } = judge(round.metric, s.predictions, answers);
    await db.update(submissions).set({ score, issues: [...issues, ...s.issues.filter((i) => i.by === "club")] }).where(eq(submissions.id, id));
  }
}
export const saveAnswers = (inductionId: number, answers: Record<string, string>) =>
  db.insert(answerKeys).values({ inductionId, answers }).onConflictDoUpdate({ target: answerKeys.inductionId, set: { answers, updatedAt: new Date() } });
export const saveRound = (values: typeof inductions.$inferInsert) => {
  const { slug: _, ...set } = values;
  return db.insert(inductions).values(values).onConflictDoUpdate({ target: inductions.slug, set });
};
export async function setClubIssues(id: number, change: (issues: Issue[]) => Issue[]) {
  const [s] = await db.select({ issues: submissions.issues }).from(submissions).where(eq(submissions.id, id));
  if (s) await db.update(submissions).set({ issues: change(s.issues) }).where(eq(submissions.id, id));
}
