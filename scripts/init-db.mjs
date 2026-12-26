import fs from "fs";
import path from "path";
import pg from "pg";

const { Client, Pool } = pg;

// Load .env.local / .env if present
function loadEnvFile(filename) {
  const fullPath = path.join(process.cwd(), filename);
  if (!fs.existsSync(fullPath)) return;
  const content = fs.readFileSync(fullPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(".env.local");
loadEnvFile(".env");

function getTargetConfig() {
  if (process.env.DATABASE_URL) {
    const url = new URL(process.env.DATABASE_URL);
    return {
      host: url.hostname || "127.0.0.1",
      port: Number(url.port || 5432),
      user: decodeURIComponent(url.username || "postgres"),
      password: decodeURIComponent(url.password || ""),
      database: url.pathname.replace(/^\//, "") || "careerly",
    };
  }
  return {
    host: process.env.PGHOST || "127.0.0.1",
    port: Number(process.env.PGPORT || 5432),
    user: process.env.PGUSER || "postgres",
    password: process.env.PGPASSWORD || "",
    database: process.env.PGDATABASE || "careerly",
  };
}

async function ensureDatabaseExists(cfg) {
  // Validate safe identifier before CREATE DATABASE
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(cfg.database)) {
    throw new Error(`Invalid database name: ${cfg.database}`);
  }

  const adminClient = new Client({
    host: cfg.host,
    port: cfg.port,
    user: cfg.user,
    password: cfg.password,
    database: "postgres",
  });

  try {
    await adminClient.connect();
    const check = await adminClient.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [cfg.database]
    );
    if (check.rowCount === 0) {
      await adminClient.query(`CREATE DATABASE "${cfg.database}"`);
      console.log(`Created database "${cfg.database}" in local PostgreSQL.`);
    } else {
      console.log(`Database "${cfg.database}" already exists.`);
    }
  } finally {
    await adminClient.end();
  }
}

async function main() {
  const cfg = getTargetConfig();
  try {
    await ensureDatabaseExists(cfg);

    const pool = new Pool({
      host: cfg.host,
      port: cfg.port,
      user: cfg.user,
      password: cfg.password,
      database: cfg.database,
    });

    try {
      const versionRes = await pool.query("SELECT version(), current_database()");
      console.log("Connected to PostgreSQL:", versionRes.rows[0].current_database);
      console.log("Version:", versionRes.rows[0].version.split(",")[0]);

      const sqlPath = path.join(process.cwd(), "database", "migrations", "001_local_postgres.sql");
      const sql = fs.readFileSync(sqlPath, "utf8");
      await pool.query(sql);

      const tablesRes = await pool.query(`
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = 'public'
        ORDER BY table_name
      `);
      console.log(
        "Tables ready (" + tablesRes.rows.length + "):",
        tablesRes.rows.map((r) => r.table_name).join(", ")
      );
    } finally {
      await pool.end();
    }
  } catch (err) {
    console.error("Database initialization failed:", err.message || err.code || String(err));
    if (err.errors) console.error(err.errors.map((e) => e.message || e.code).join("; "));
    process.exitCode = 1;
  }
}

main();
