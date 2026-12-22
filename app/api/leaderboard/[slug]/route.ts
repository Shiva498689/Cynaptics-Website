import { getRound, getStandings, phaseOf } from "@/db/rounds";
import { getUser, isAdmin } from "@/lib/session";

/** What the leaderboard on a round's page asks for every few seconds. */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const user = await getUser();
  if (!user) return Response.json({ error: "Sign in first" }, { status: 401 });
  const round = await getRound((await params).slug);
  if (!round || (phaseOf(round) === "draft" && !isAdmin(user))) return Response.json({ error: "No such round" }, { status: 404 });
  return Response.json(await getStandings(round, user.id), { headers: { "Cache-Control": "private, no-store" } });
}
