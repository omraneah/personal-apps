import { defineConfig } from "drizzle-kit";

// One Postgres database for the portfolio (Neon via Vercel). Today only the journal uses it.
export default defineConfig({
  schema: "./app/journal/_lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || "" },
});
