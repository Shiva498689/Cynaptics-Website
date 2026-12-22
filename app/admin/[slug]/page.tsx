import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Refresh } from "@/components/admin/refresh";
import { RoundDashboard } from "@/components/admin/round";
import { AdminShell, viewOf } from "@/components/admin/shell";
import { countStudents, getAnswers, getBoard, getRound, getSubmissions } from "@/db/rounds";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ view?: string; student?: string; show?: string }> };
export default async function AdminRound({ params, searchParams }: Props) {
  const [{ slug }, { view: wanted, student, show }] = await Promise.all([params, searchParams]);
  const user = await requireAdmin(`/admin/${slug}`);
  const round = await getRound(slug);
  if (!round) notFound();
  const [submissions, answers, board, students] = await Promise.all([getSubmissions(round.id), getAnswers(round.id), getBoard(round), countStudents(round.id)]);
  const view = viewOf(wanted);
  const base = `/admin/${slug}`;
  return (
    <AdminShell email={user.email} home="/admin" round={{ title: round.title, base, view }}>
      {view !== "settings" && <Refresh />}
      <RoundDashboard round={round} board={board} submissions={submissions} students={students} hasKey={Boolean(answers)} view={view} base={base} student={student} show={show} />
    </AdminShell>
  );
}
