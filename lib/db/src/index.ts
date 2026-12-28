import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

export const pool = new Pool({ connectionString: process.env.DATABASE_URL, keepAlive: true });
// Without a listener, an idle connection dropped by the server crashes the process.
pool.on("error", (err) => console.error("Idle database connection dropped:", err.message));
export const db = drizzle(pool, { schema });

export * from "./schema";
