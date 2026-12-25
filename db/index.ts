import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

/** Without a database the public pages show the content in content.ts, and nobody can sign in. */
export const hasDb = Boolean(process.env.DATABASE_URL);
// Never connected to when there is none: the client only connects on its first query.
const url = process.env.DATABASE_URL || "postgres://localhost/none";

// Hosted transaction poolers (Supabase, Neon) need unnamed statements. The local
// database is one shared session, where unnamed statements from two connections
// overwrite each other, so it needs named ones.
const prepare = ["127.0.0.1", "localhost"].includes(new URL(url).hostname);
// Reuse one client across hot reloads.
const store = globalThis as unknown as { sql?: ReturnType<typeof postgres> };
export const sql = (store.sql ??= connect(url));
export const db = drizzle(sql, { schema });

function connect(url: string) {
  // A database that can't be reached fails in seconds, not after a 30-second wait per query.
  const client = postgres(url, { max: 1, prepare, idle_timeout: 20, connect_timeout: 8 });
  // Drizzle sends everything through `unsafe`, with `prepare` forced off.
  const unsafe = client.unsafe.bind(client);
  client.unsafe = ((query, params, options) => unsafe(query, params, { ...options, prepare })) as typeof client.unsafe;
  return client;
}
