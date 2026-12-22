import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "./index";
import { achievements, events, inductions, members, posts, projects, roadmaps } from "./schema";

export const getAchievements = () => db.select().from(achievements).orderBy(asc(achievements.position), desc(achievements.heldOn));
export const getProjects = () => db.select().from(projects).orderBy(asc(projects.position), desc(projects.year));
export const getFeaturedProjects = () => db.select().from(projects).where(eq(projects.featured, true)).orderBy(asc(projects.position));
export const getEvents = () => db.select().from(events).orderBy(desc(events.heldOn));
export const getRoadmaps = () => db.select().from(roadmaps).orderBy(asc(roadmaps.id));
export const getInductions = () => db.select().from(inductions).orderBy(desc(inductions.heldOn));
export const getMembers = (team: "core" | "member") => db.select().from(members).where(eq(members.team, team)).orderBy(asc(members.position));

/** Only published posts ever reach the public site. */
export const getPosts = () => db.select().from(posts).where(eq(posts.status, "published")).orderBy(desc(posts.publishedAt));
export async function getPost(slug: string) {
  const [post] = await db.select().from(posts).where(and(eq(posts.slug, slug), eq(posts.status, "published")));
  return post;
}

export type Achievement = Awaited<ReturnType<typeof getAchievements>>[number];
export type Project = Awaited<ReturnType<typeof getProjects>>[number];
export type Member = Awaited<ReturnType<typeof getMembers>>[number];
