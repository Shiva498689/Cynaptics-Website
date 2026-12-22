import { getTableColumns, sql, type SQL } from "drizzle-orm";
import type { PgDatabase, PgTable } from "drizzle-orm/pg-core";
import { ACHIEVEMENTS, EVENTS, INDUCTIONS, MEMBERS, POSTS, PROJECTS, ROADMAPS } from "./content";
import { achievements, events, inductions, members, posts, projects, roadmaps } from "./schema";

/** Writes the starter content. Safe to re-run: rows are matched by slug. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function seed(db: PgDatabase<any, any, any>) {
  const upsert = async <T extends PgTable>(table: T, rows: T["$inferInsert"][]) => {
    const columns = getTableColumns(table);
    const set: Record<string, SQL> = {};
    for (const [key, column] of Object.entries(columns)) {
      if (key !== "id" && key !== "slug") set[key] = sql.raw(`excluded."${column.name}"`);
    }
    for (const row of rows) {
      await db.insert(table).values(row as never).onConflictDoUpdate({ target: columns.slug, set: set as never });
    }
  };
  await upsert(achievements, ACHIEVEMENTS);
  await upsert(projects, PROJECTS);
  await upsert(events, EVENTS);
  await upsert(roadmaps, ROADMAPS);
  await upsert(posts, POSTS);
  await upsert(inductions, INDUCTIONS);
  await upsert(members, MEMBERS);
}
