import { migrate } from "drizzle-orm/postgres-js/migrator";
import { db, sql } from "../db";

await migrate(db, { migrationsFolder: "db/migrations" });
await sql.end();
console.log("Migrations applied");
