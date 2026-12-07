import "server-only";
import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");

// One pool per function instance. attachDatabasePool lets Vercel Fluid compute
// close idle clients before an instance is suspended. Works with Neon and local Postgres.
const pool = new Pool({ connectionString, max: 5, idleTimeoutMillis: 5_000 });
attachDatabasePool(pool);

export const db = drizzle(pool, { schema });
