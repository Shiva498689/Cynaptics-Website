import { getFile, getRound } from "@/db/rounds";
import { getUser, isAdmin } from "@/lib/session";

/** The predictions a student sent, as they sent them. */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string; id: string }> }) {
  const [user, { slug, id }] = await Promise.all([getUser(), params]);
  const round = user && isAdmin(user) && /^\d{1,9}$/.test(id) && (await getRound(slug));
  const file = round && (await getFile(Number(id), round.id));
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(file.predictions, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="submission-${id}.csv"`, "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store" },
  });
}
