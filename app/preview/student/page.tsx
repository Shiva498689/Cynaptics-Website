import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Challenge, STUDENT_VIEWS, type StudentView } from "@/components/induction/challenge";
import { sampleRound, VIEWER } from "@/lib/sample-round";

export const metadata: Metadata = { title: "Preview: student", robots: { index: false } };

/** What a student sees, with made-up data. Only there while SHOW_PREVIEW is 1. */
export default async function StudentPreview({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  await connection();
  if (process.env.SHOW_PREVIEW !== "1") notFound();
  const { view: wanted = "" } = await searchParams;
  const view = wanted in STUDENT_VIEWS ? (wanted as StudentView) : "welcome";
  const { round, submissions, board } = sampleRound();
  const own = submissions.filter((s) => s.userId === VIEWER);
  return <Challenge demo view={view} round={round} phase="open" name={own[0].name} saved={{ codeUrl: own[0].codeUrl, note: own[0].note }} own={own} standings={board.map((r) => ({ place: r.place, name: r.name, score: r.score, tries: r.tries, you: r.userId === VIEWER }))} left={3} />;
}
