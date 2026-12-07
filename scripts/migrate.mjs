// Applies pending SQL migrations from ./drizzle before `next build`.
// On Vercel a missing DATABASE_URL fails the build; locally it is skipped so the
// other apps build without a database.
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!connectionString) {
  if (process.env.VERCEL) {
    console.error("migrate: DATABASE_URL is not set");
    process.exit(1);
  }
  console.warn("migrate: DATABASE_URL not set — skipping migrations (local build)");
  process.exit(0);
}

const client = new pg.Client({ connectionString });
await client.connect();
try {
  await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
  console.log("migrate: database schema is up to date");
} finally {
  await client.end();
}
