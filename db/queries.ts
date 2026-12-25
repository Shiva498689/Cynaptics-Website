import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import * as content from "./content";
import { db, hasDb } from "./index";
import { achievements, events, inductions, members, posts, projects } from "./schema";

/** Rows of content.ts as the database would give them back. */
const rows = <Row>(list: object[]) => list.map((row, i) => ({ id: i + 1, team: [], people: [], authors: [], topics: [], tasks: [], links: [], shelf: "problem", isOpen: false, closesAt: null, ...row })) as Row[];
const ordered = <Row extends { position: number }>(list: Row[]) => list.toSorted((a, b) => a.position - b.position);
const newest = <Row extends { heldOn: string }>(list: Row[]) => list.toSorted((a, b) => b.heldOn.localeCompare(a.heldOn));

/** The public pages read the database when there is one. If it can't be reached they show content.ts,
 *  so a wrong or paused database never takes the site down or fails a build. */
async function read<Row>(query: () => Promise<Row>, fallback: () => Row): Promise<Row> {
  if (!hasDb) return fallback();
  try {
    return await query();
  } catch (error) {
    console.error("Database unreachable, showing content.ts instead:", (error as Error).cause ?? error);
    return fallback();
  }
}

export type Achievement = typeof achievements.$inferSelect;
export type Project = typeof projects.$inferSelect;
export type Member = typeof members.$inferSelect;
type Post = typeof posts.$inferSelect;

export const getAchievements = () => read(() => db.select().from(achievements).orderBy(asc(achievements.position), desc(achievements.heldOn)), () => ordered(rows<Achievement>(content.ACHIEVEMENTS)));
export const getProjects = () => read(() => db.select().from(projects).orderBy(desc(projects.year), asc(projects.position)), () => ordered(rows<Project>(content.PROJECTS)));
export const getEvents = () => read(() => db.select().from(events).orderBy(desc(events.heldOn)), () => newest(rows<typeof events.$inferSelect>(content.EVENTS)));
export const getInductions = () => read(() => db.select().from(inductions).orderBy(desc(inductions.heldOn)), () => newest(rows<typeof inductions.$inferSelect>(content.INDUCTIONS)));
export const getMembers = (team: "core" | "member") => read(() => db.select().from(members).where(eq(members.team, team)).orderBy(asc(members.position)), () => ordered(rows<Member>(content.MEMBERS.map((m) => ({ ...m, team: m.team ?? "core" })))).filter((m) => m.team === team));

const publishedFromContent = () => rows<Post>(content.POSTS).filter((p) => p.status === "published");
/** Only published posts ever reach the public site. */
export const getPosts = () => read(() => db.select().from(posts).where(eq(posts.status, "published")).orderBy(desc(posts.publishedAt)), publishedFromContent);
export const getPost = (slug: string) =>
  read(
    async () => (await db.select().from(posts).where(and(eq(posts.slug, slug), eq(posts.status, "published"))))[0],
    () => publishedFromContent().find((p) => p.slug === slug),
  );
