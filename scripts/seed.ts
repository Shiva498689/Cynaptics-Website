import { db, sql } from "../db";
import { seed } from "../db/seed";

await seed(db);
await sql.end();
console.log("Seed content written");
