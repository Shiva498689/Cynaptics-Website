// A real Postgres engine (PGlite) on localhost, so the site runs without Docker
// or an account. Data lives in .data/. It migrates, and seeds an empty database.
import { mkdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { projects } from "../db/schema";
import { seed } from "../db/seed";

mkdirSync(".data", { recursive: true });
const client = await PGlite.create(".data/pg");
const db = drizzle(client);
await migrate(db, { migrationsFolder: "db/migrations" });
if ((await db.select({ id: projects.id }).from(projects).limit(1)).length === 0) await seed(db);

const server = new PGLiteSocketServer({ db: client, host: "127.0.0.1", port: 54329, maxConnections: 20 });
await server.start();
console.log("Postgres ready on 127.0.0.1:54329");

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, async () => {
    await server.stop();
    await client.close();
    process.exit(0);
  });
}
