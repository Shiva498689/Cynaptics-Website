import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import * as content from "./content";
import { db, hasDb } from "./index";
import { achievements, events, inductions, members, posts, projects } from "./schema";

/** Rows of content.ts as the database would give them back. */
const rows = <Row>(list: object[]) => list.map((row, i) => ({ id: i + 1, team: [], people: [], authors: [], topics: [], tasks: [], links: [], shelf: "problem", isOpen: false, closesAt: null, ...row })) as Row[];
const ordered = <Row extends { position: number }>(list: Row[]) => list.toSorted((a, b) => a.position - b.position);
const newest = <Row extends { heldOn: string }>(list: Row[]) => list.toSorted((a, b) => b.heldOn.localeCompare(a.heldOn));

export type Achievement = typeof achievements.$inferSelect;
export type Project = typeof projects.$inferSelect;
export type Member = typeof members.$inferSelect;
type Post = typeof posts.$inferSelect;

export const getAchievements = async () => hasDb ? db.select().from(achievements).orderBy(asc(achievements.position), desc(achievements.heldOn)) : ordered(rows<Achievement>(content.ACHIEVEMENTS));
export const getProjects = async () => hasDb ? db.select().from(projects).orderBy(desc(projects.year), asc(projects.position)) : ordered(rows<Project>(content.PROJECTS));
export const getEvents = async () => hasDb ? db.select().from(events).orderBy(desc(events.heldOn)) : newest(rows<typeof events.$inferSelect>(content.EVENTS));
export const getInductions = async () => hasDb ? db.select().from(inductions).orderBy(desc(inductions.heldOn)) : newest(rows<typeof inductions.$inferSelect>(content.INDUCTIONS));
export const getMembers = async (team: "core" | "member") => hasDb ? db.select().from(members).where(eq(members.team, team)).orderBy(asc(members.position)) : ordered(rows<Member>(content.MEMBERS.map((m) => ({ ...m, team: m.team ?? "core" })))).filter((m) => m.team === team);

/** Only published posts ever reach the public site. */
export const getPosts = async () => hasDb ? db.select().from(posts).where(eq(posts.status, "published")).orderBy(desc(posts.publishedAt)) : rows<Post>(content.POSTS).filter((p) => p.status === "published");
export async function getPost(slug: string) {
  if (!hasDb) return (await getPosts()).find((p) => p.slug === slug);
  const [post] = await db.select().from(posts).where(and(eq(posts.slug, slug), eq(posts.status, "published")));
  return post;
}
