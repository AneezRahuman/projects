import fs from "fs";
import path from "path";
import { Pool } from "pg";

declare global {
  var __careerlyPgPool: Pool | undefined;
  var __careerlySchemaReady: Promise<void> | undefined;
}

function buildPool(): Pool {
  if (process.env.DATABASE_URL) {
    return new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    });
  }

  return new Pool({
    host: process.env.PGHOST || "127.0.0.1",
    port: Number(process.env.PGPORT || 5432),
    database: process.env.PGDATABASE || "careerly",
    user: process.env.PGUSER || "postgres",
    password: process.env.PGPASSWORD || "",
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  });
}

export function getPool(): Pool {
  if (!global.__careerlyPgPool) {
    global.__careerlyPgPool = buildPool();
  }
  return global.__careerlyPgPool;
}

/**
 * Ensures all required tables exist in the connected local PostgreSQL database.
 * Idempotent: safe to run on first request or via `npm run db:init`.
 */
export async function ensureSchema(): Promise<void> {
  if (!global.__careerlySchemaReady) {
    global.__careerlySchemaReady = (async () => {
      const pool = getPool();
      const sqlPath = path.join(
        process.cwd(),
        "database",
        "migrations",
        "001_local_postgres.sql"
      );
      if (fs.existsSync(sqlPath)) {
        const sql = fs.readFileSync(sqlPath, "utf8");
        await pool.query(sql);
      }
    })().catch((err) => {
      // Allow retry if PostgreSQL wasn't ready yet
      global.__careerlySchemaReady = undefined;
      throw err;
    });
  }
  return global.__careerlySchemaReady;
}

export async function dbQuery<T extends Record<string, unknown> = Record<string, unknown>>(
  text: string,
  params?: unknown[]
): Promise<{ rows: T[]; rowCount: number | null }> {
  await ensureSchema();
  const pool = getPool();
  const result = await pool.query<T>(text, params);
  return { rows: result.rows, rowCount: result.rowCount };
}
