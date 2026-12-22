import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { hasDb } from "@/db";
import { auth, isCollege } from "./auth";

/** The signed-in student, or nothing. */
export const getUser = cache(async () => {
  if (!hasDb) return;
  const session = await auth.api.getSession({ headers: await headers() });
  return session && isCollege(session.user) ? session.user : undefined;
});
export type User = NonNullable<Awaited<ReturnType<typeof getUser>>>;

/** For pages and actions that need a student; anyone else signs in first and comes back to `to`. */
export async function requireUser(to: string) {
  return (await getUser()) ?? redirect(`/login?to=${encodeURIComponent(to)}`);
}

const admins = new Set((process.env.ADMIN_EMAILS ?? "").toLowerCase().split(",").map((e) => e.trim()).filter(Boolean));
export const isAdmin = (user: { email: string }) => admins.has(user.email.toLowerCase());

/** For the dashboard. To everyone else it does not exist. */
export async function requireAdmin(to = "/admin") {
  const user = await requireUser(to);
  return isAdmin(user) ? user : notFound();
}

/** A place on this site to go to, or "/login"; never another site's address. */
export const safePath = (to: unknown) => (typeof to === "string" && /^\/(?![/\\])[^\\\s]*$/.test(to) ? to : "/login");
