import { notFound } from "next/navigation";
import { Challenge, type StudentView } from "@/components/induction/challenge";
import { countRecent, getEntry, getOwnSubmissions, getRound, getStandings, phaseOf } from "@/db/rounds";
import { isAdmin, requireUser } from "@/lib/session";

/** One of the student's pages of a round, after checking who is asking. */
export async function RoundView({ params, view }: { params: Promise<{ slug: string }>; view: StudentView }) {
  const { slug } = await params;
  const user = await requireUser(`/induction/${slug}${view === "welcome" ? "" : `/${view}`}`);
  const round = await getRound(slug);
  const phase = round && phaseOf(round);
  if (!round || !phase || (phase === "draft" && !isAdmin(user))) notFound();
  const [entry, own, standings, used] = await Promise.all([getEntry(user.id, round.id), getOwnSubmissions(user.id, round.id), getStandings(round, user.id), countRecent(user.id, round.id)]);
  return <Challenge view={view} round={round} phase={phase} name={user.name} saved={{ codeUrl: entry.codeUrl, note: entry.note }} own={own} standings={standings} left={Math.max(0, round.dailyLimit - used)} />;
}
