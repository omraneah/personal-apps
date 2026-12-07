import "server-only";
import { attachDatabasePool } from "@vercel/functions";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

let instance: NodePgDatabase<typeof schema> | undefined;

/**
 * One pool per function instance, created on first use so the rest of the portfolio
 * builds and runs without DATABASE_URL. attachDatabasePool lets Vercel Fluid compute
 * close idle clients before an instance is suspended. Works with Neon and local Postgres.
 */
export function db(): NodePgDatabase<typeof schema> {
  if (instance) return instance;
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");
  const pool = new Pool({ connectionString, max: 5, idleTimeoutMillis: 5_000 });
  attachDatabasePool(pool);
  instance = drizzle(pool, { schema });
  return instance;
}
