import { sql } from "drizzle-orm";
import { bigint, boolean, date, doublePrecision, index, integer, jsonb, pgEnum, pgTable, primaryKey, serial, text, timestamp } from "drizzle-orm/pg-core";

/* Row level security is on for every table, with no policies: hosts such as Supabase also offer
   the database over a public API, which must not reach any of this. The site itself connects
   as the owner, whom it does not affect. */

export type Link = { label: string; href: string };
export type RoadmapStep = { title: string; summary: string; covers: string; build?: string; resources: Link[] };

export const medal = pgEnum("medal", ["gold", "silver", "bronze"]);
export const projectKind = pgEnum("project_kind", ["industry", "competition", "club"]);
export const postStatus = pgEnum("post_status", ["draft", "in_review", "changes_requested", "published"]);

/** The trophies in the Hall of Fame. Every row cites a source. `shelf` is "meet" for a whole
 *  Inter IIT Tech Meet and "problem" for one problem statement. `heldOn` orders the shelf and
 *  is only accurate to the month; `dateLabel` is what people read. `label` is the short title
 *  under the trophy, `placing` the result in words, `summary` the paragraph beside it. */
export const achievements = pgTable("achievements", {
  id: serial().primaryKey(),
  slug: text().notNull().unique(),
  title: text().notNull(),
  event: text().notNull(),
  host: text(),
  heldOn: date("held_on").notNull(),
  dateLabel: text("date_label").notNull(),
  /** Place on the shelf, left to right and top to bottom. */
  position: integer().notNull().default(0),
  shelf: text({ enum: ["meet", "problem"] }).notNull().default("problem"),
  label: text().notNull().default(""),
  placing: text().notNull().default(""),
  summary: text().notNull().default(""),
  photo: text(),
  photoAlt: text("photo_alt"),
  medal: medal().notNull(),
  partner: text().notNull(),
  problem: text().notNull(),
  result: text().notNull(),
  team: text().array().notNull().default(sql`'{}'::text[]`),
  links: jsonb().$type<Link[]>().notNull().default([]),
  sourceUrl: text("source_url").notNull(),
}).enableRLS();

export const projects = pgTable("projects", {
  id: serial().primaryKey(),
  slug: text().notNull().unique(),
  title: text().notNull(),
  kind: projectKind().notNull(),
  year: integer().notNull(),
  context: text().notNull(),
  summary: text().notNull(),
  outcome: text(),
  photo: text(),
  photoAlt: text("photo_alt"),
  topics: text().array().notNull().default(sql`'{}'::text[]`),
  links: jsonb().$type<Link[]>().notNull().default([]),
  featured: boolean().notNull().default(false),
  position: integer().notNull().default(100),
}).enableRLS();

export const events = pgTable("events", {
  id: serial().primaryKey(),
  slug: text().notNull().unique(),
  title: text().notNull(),
  heldOn: date("held_on").notNull(),
  venue: text(),
  summary: text().notNull(),
  people: text().array().notNull().default(sql`'{}'::text[]`),
}).enableRLS();

export const roadmaps = pgTable("roadmaps", {
  id: serial().primaryKey(),
  slug: text().notNull().unique(),
  title: text().notNull(),
  summary: text().notNull(),
  steps: jsonb().$type<RoadmapStep[]>().notNull(),
  branches: jsonb().$type<RoadmapStep[]>().notNull().default([]),
}).enableRLS();

/** `externalUrl` is set for writing published elsewhere; otherwise `body` holds Markdown. */
export const posts = pgTable(
  "posts",
  {
    id: serial().primaryKey(),
    slug: text().notNull().unique(),
    title: text().notNull(),
    excerpt: text().notNull(),
    body: text(),
    externalUrl: text("external_url"),
    publisher: text(),
    authors: text().array().notNull().default(sql`'{}'::text[]`),
    status: postStatus().notNull().default("draft"),
    reviewNote: text("review_note"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("posts_status_published_idx").on(t.status, t.publishedAt)],
).enableRLS();

export const inductions = pgTable("inductions", {
  id: serial().primaryKey(),
  slug: text().notNull().unique(),
  title: text().notNull(),
  heldOn: date("held_on").notNull(),
  summary: text().notNull(),
  tasks: jsonb().$type<{ title: string; detail: string }[]>().notNull().default([]),
  links: jsonb().$type<Link[]>().notNull().default([]),
  isOpen: boolean("is_open").notNull().default(false),
  /** The problem statement, in Markdown. Only signed-in students see it, on /induction/<slug>. */
  statement: text().notNull().default(""),
  closesAt: timestamp("closes_at", { withTimezone: true }),
  metric: text({ enum: ["accuracy", "f1", "rmse"] }).notNull().default("accuracy"),
  /** Submissions one student may make in 24 hours. */
  dailyLimit: integer("daily_limit").notNull().default(5),
}).enableRLS();

/** The right answers of a round, by row id. In a table of their own so that no page can load
 *  them along with the round. */
export const answerKeys = pgTable("answer_keys", {
  inductionId: integer("induction_id").primaryKey().references(() => inductions.id, { onDelete: "cascade" }),
  answers: jsonb().$type<Record<string, string>>().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}).enableRLS();

/** A student taking part in a round, with what they have filled in but not yet submitted. */
export const entries = pgTable(
  "entries",
  {
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    inductionId: integer("induction_id").notNull().references(() => inductions.id, { onDelete: "cascade" }),
    codeUrl: text("code_url").notNull().default(""),
    note: text().notNull().default(""),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.inductionId] })],
).enableRLS();

/** `by` says who found it: the automatic check, or someone from the club. */
export type Issue = { by: "check" | "club"; text: string };
/** `score` is empty when the file could not be scored, or there is no answer key yet. */
export const submissions = pgTable(
  "submissions",
  {
    id: serial().primaryKey(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    inductionId: integer("induction_id").notNull().references(() => inductions.id, { onDelete: "cascade" }),
    codeUrl: text("code_url").notNull().default(""),
    note: text().notNull().default(""),
    fileName: text("file_name").notNull(),
    predictions: text().notNull(),
    score: doublePrecision(),
    issues: jsonb().$type<Issue[]>().notNull().default([]),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("submissions_round_user_idx").on(t.inductionId, t.userId, t.createdAt)],
).enableRLS();

/* Sign-in, run by Better Auth (lib/auth.ts), which decides these columns. */
const stamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
};
export const users = pgTable("users", {
  id: text().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text(),
  ...stamps,
}).enableRLS();
export const sessions = pgTable(
  "sessions",
  {
    id: text().primaryKey(),
    token: text().notNull().unique(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    ...stamps,
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
).enableRLS();
export const accounts = pgTable(
  "accounts",
  {
    id: text().primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text(),
    password: text(),
    ...stamps,
  },
  (t) => [index("accounts_user_idx").on(t.userId)],
).enableRLS();
export const verifications = pgTable(
  "verifications",
  {
    id: text().primaryKey(),
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ...stamps,
  },
  (t) => [index("verifications_identifier_idx").on(t.identifier)],
).enableRLS();
export const rateLimits = pgTable("rate_limits", {
  id: text().primaryKey(),
  key: text().notNull().unique(),
  count: integer().notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
}).enableRLS();

/** The people of the club: the core team, on the home and About pages, and the members, on
 *  About. A row without a name is shown as an open place. */
export const members = pgTable("members", {
  id: serial().primaryKey(),
  slug: text().notNull().unique(),
  role: text().notNull(),
  team: text({ enum: ["core", "member"] }).notNull().default("core"),
  name: text(),
  photo: text(),
  linkedin: text(),
  github: text(),
  position: integer().notNull().default(100),
}).enableRLS();
