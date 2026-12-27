import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { Pool, types, type PoolClient, type QueryResultRow } from "pg";
import { SCHEMA_SQL } from "./schema";
import { SCHEMA_PG_SQL } from "./schema-pg";
import { SEED_VERSION, applySeedUpdates, seedDatabase } from "./seed";

export type SQLInput = string | number | bigint | boolean | null | Uint8Array | undefined;

export interface Db {
  readonly dialect: "sqlite" | "postgres";
  all<T = Record<string, unknown>>(sql: string, ...params: SQLInput[]): Promise<T[]>;
  get<T = Record<string, unknown>>(sql: string, ...params: SQLInput[]): Promise<T | undefined>;
  run(sql: string, ...params: SQLInput[]): Promise<void>;
  tx<T>(fn: (tx: Db) => Promise<T>): Promise<T>;
}

const globalForDb = globalThis as unknown as {
  __lamsaDb?: Promise<Db>;
  __lamsaPool?: Pool;
  __pgTypes?: boolean;
};

/** PostgreSQL returns int8/numeric as strings; the app expects numbers. */
function configurePgTypes() {
  if (globalForPgTypes()) return;
  types.setTypeParser(20, (v) => Number(v));
  types.setTypeParser(1700, (v) => Number(v));
}

function globalForPgTypes(): boolean {
  if (globalForDb.__pgTypes) return true;
  globalForDb.__pgTypes = true;
  return false;
}

const NOW_EXPR_PG = "to_char(timezone('utc', now()), 'YYYY-MM-DD HH24:MI:SS')";

/**
 * Translate the app's portable SQL (SQLite-flavoured) to PostgreSQL:
 * `?` placeholders become `$n`, CURRENT_TIMESTAMP keeps the same UTC text
 * format SQLite produced, and LIKE becomes case-insensitive ILIKE.
 */
export function toPgSql(sql: string): string {
  let out = "";
  let i = 0;
  let n = 0;
  while (i < sql.length) {
    const ch = sql[i];
    if (ch === "'" || ch === '"') {
      const quote = ch;
      let j = i + 1;
      while (j < sql.length) {
        if (sql[j] === quote) {
          if (sql[j + 1] === quote) {
            j += 2;
            continue;
          }
          j += 1;
          break;
        }
        j += 1;
      }
      out += sql.slice(i, j);
      i = j;
      continue;
    }
    if (ch === "?") {
      n += 1;
      out += `$${n}`;
      i += 1;
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      let j = i + 1;
      while (j < sql.length && /[A-Za-z0-9_]/.test(sql[j])) j += 1;
      const word = sql.slice(i, j);
      const upper = word.toUpperCase();
      if (upper === "CURRENT_TIMESTAMP") out += NOW_EXPR_PG;
      else if (upper === "LIKE") out += "ILIKE";
      else out += word;
      i = j;
      continue;
    }
    out += ch;
    i += 1;
  }
  return out.replace(/datetime\('now'\)/gi, NOW_EXPR_PG);
}

function normalizeSqliteParams(params: SQLInput[]) {
  return params.map((p) => {
    if (p === undefined) return null;
    if (typeof p === "boolean") return p ? 1 : 0;
    return p;
  }) as (string | number | bigint | null | Uint8Array)[];
}

function normalizePgParams(params: SQLInput[]) {
  return params.map((p) => {
    if (p === undefined) return null;
    if (typeof p === "boolean") return p ? 1 : 0;
    return p;
  });
}

function sqliteExecutor(db: DatabaseSync): Db {
  const exec: Db = {
    dialect: "sqlite",
    async all<T>(sql: string, ...params: SQLInput[]): Promise<T[]> {
      return db.prepare(sql).all(...normalizeSqliteParams(params)) as T[];
    },
    async get<T>(sql: string, ...params: SQLInput[]): Promise<T | undefined> {
      return db.prepare(sql).get(...normalizeSqliteParams(params)) as T | undefined;
    },
    async run(sql: string, ...params: SQLInput[]): Promise<void> {
      db.prepare(sql).run(...normalizeSqliteParams(params));
    },
    async tx<T>(fn: (tx: Db) => Promise<T>): Promise<T> {
      db.exec("BEGIN");
      try {
        const result = await fn(exec);
        db.exec("COMMIT");
        return result;
      } catch (error) {
        try {
          db.exec("ROLLBACK");
        } catch {
          /* already rolled back */
        }
        throw error;
      }
    },
  };
  return exec;
}

function migrateSqlite(db: DatabaseSync) {
  const columns = new Set(
    (db.prepare("PRAGMA table_info(designs)").all() as { name: string }[]).map((c) => c.name),
  );
  const additions: [string, string][] = [
    ["description_fr", "TEXT"],
    ["description_ar", "TEXT"],
    ["description_en", "TEXT"],
    ["image_source", "TEXT"],
    ["license_note", "TEXT"],
    ["updated_at", "TEXT"],
  ];
  for (const [name, type] of additions) {
    if (!columns.has(name)) db.exec(`ALTER TABLE designs ADD COLUMN ${name} ${type}`);
  }
}

function createPool(): Pool {
  configurePgTypes();
  if (!globalForDb.__lamsaPool) {
    let connectionString = (process.env.DATABASE_URL ?? "").trim();
    let ssl: { rejectUnauthorized: boolean } | undefined;
    try {
      const url = new URL(connectionString);
      const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
      if (!local) {
        ssl = { rejectUnauthorized: (process.env.DATABASE_SSL ?? "").toLowerCase() === "verify" };
        url.searchParams.delete("sslmode");
        url.searchParams.delete("ssl");
        connectionString = url.toString();
      }
    } catch {
      /* leave defaults */
    }
    globalForDb.__lamsaPool = new Pool({
      connectionString,
      ssl,
      max: Number(process.env.DATABASE_POOL_MAX ?? 5),
      idleTimeoutMillis: 30_000,
    });
  }
  return globalForDb.__lamsaPool;
}

async function runPg(client: Pool | PoolClient, sql: string, params: SQLInput[]): Promise<QueryResultRow[]> {
  const result = await client.query(toPgSql(sql), normalizePgParams(params));
  return result.rows as QueryResultRow[];
}

function pgClientExecutor(client: PoolClient, owned: boolean): Db {
  const exec: Db = {
    dialect: "postgres",
    async all<T>(sql: string, ...params: SQLInput[]): Promise<T[]> {
      return (await runPg(client, sql, params)) as T[];
    },
    async get<T>(sql: string, ...params: SQLInput[]): Promise<T | undefined> {
      const rows = (await runPg(client, sql, params)) as T[];
      return rows[0];
    },
    async run(sql: string, ...params: SQLInput[]): Promise<void> {
      await runPg(client, sql, params);
    },
    async tx<T>(fn: (tx: Db) => Promise<T>): Promise<T> {
      if (owned) {
        await client.query("BEGIN");
        try {
          const result = await fn(exec);
          await client.query("COMMIT");
          return result;
        } catch (error) {
          await client.query("ROLLBACK").catch(() => {});
          throw error;
        }
      }
      const txClient = await createPool().connect();
      try {
        await txClient.query("BEGIN");
        const result = await fn(pgClientExecutor(txClient, true));
        await txClient.query("COMMIT");
        return result;
      } catch (error) {
        await txClient.query("ROLLBACK").catch(() => {});
        throw error;
      } finally {
        txClient.release();
      }
    },
  };
  return exec;
}

function pgPoolExecutor(pool: Pool): Db {
  const exec: Db = {
    dialect: "postgres",
    async all<T>(sql: string, ...params: SQLInput[]): Promise<T[]> {
      return (await runPg(pool, sql, params)) as T[];
    },
    async get<T>(sql: string, ...params: SQLInput[]): Promise<T | undefined> {
      const rows = (await runPg(pool, sql, params)) as T[];
      return rows[0];
    },
    async run(sql: string, ...params: SQLInput[]): Promise<void> {
      await runPg(pool, sql, params);
    },
    async tx<T>(fn: (tx: Db) => Promise<T>): Promise<T> {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const result = await fn(pgClientExecutor(client, true));
        await client.query("COMMIT");
        return result;
      } catch (error) {
        await client.query("ROLLBACK").catch(() => {});
        throw error;
      } finally {
        client.release();
      }
    },
  };
  return exec;
}

async function checkSeed(exec: Db) {
  const row = await exec.get<{ c: number }>("SELECT COUNT(*) AS c FROM brands");
  if ((row?.c ?? 0) === 0) await seedDatabase(exec);
  const version = await exec.get<{ value: string }>("SELECT value FROM settings WHERE key = 'seed_version'");
  if (Number(version?.value ?? 0) < SEED_VERSION) await applySeedUpdates(exec);
}

async function createSqliteDb(): Promise<Db> {
  const dataDir = process.env.DATA_DIR || path.join(process.cwd(), "storage");
  fs.mkdirSync(dataDir, { recursive: true });
  const file = path.join(dataDir, "lamsa.db");
  const raw = new DatabaseSync(file);
  raw.exec("PRAGMA journal_mode = WAL;");
  raw.exec("PRAGMA foreign_keys = ON;");
  raw.exec(SCHEMA_SQL);
  migrateSqlite(raw);
  const exec = sqliteExecutor(raw);
  await checkSeed(exec);
  return exec;
}

async function createPgDb(): Promise<Db> {
  const pool = createPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    try {
      await client.query("SELECT pg_advisory_xact_lock($1)", [834712301]);
      await client.query(SCHEMA_PG_SQL);
      await client.query(
        "ALTER TABLE designs ADD COLUMN IF NOT EXISTS description_fr TEXT, ADD COLUMN IF NOT EXISTS description_ar TEXT, ADD COLUMN IF NOT EXISTS description_en TEXT, ADD COLUMN IF NOT EXISTS image_source TEXT, ADD COLUMN IF NOT EXISTS license_note TEXT, ADD COLUMN IF NOT EXISTS updated_at TEXT",
      );
      const exec = pgClientExecutor(client, true);
      await checkSeed(exec);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      throw error;
    }
    return pgPoolExecutor(pool);
  } finally {
    client.release();
  }
}

export function usingPostgres(): boolean {
  return Boolean((process.env.DATABASE_URL ?? "").trim());
}

export async function getDb(): Promise<Db> {
  if (!globalForDb.__lamsaDb) {
    globalForDb.__lamsaDb = (usingPostgres() ? createPgDb() : createSqliteDb()).catch((error) => {
      globalForDb.__lamsaDb = undefined;
      throw error;
    });
  }
  return globalForDb.__lamsaDb;
}

export async function all<T = Record<string, unknown>>(sql: string, ...params: SQLInput[]): Promise<T[]> {
  return (await getDb()).all<T>(sql, ...params);
}

export async function get<T = Record<string, unknown>>(sql: string, ...params: SQLInput[]): Promise<T | undefined> {
  return (await getDb()).get<T>(sql, ...params);
}

export async function run(sql: string, ...params: SQLInput[]): Promise<void> {
  return (await getDb()).run(sql, ...params);
}

export async function tx<T>(fn: (tx: Db) => Promise<T>): Promise<T> {
  return (await getDb()).tx(fn);
}

export async function getSetting(key: string, fallback = ""): Promise<string> {
  const row = await get<{ value: string }>("SELECT value FROM settings WHERE key = ?", key);
  return row?.value ?? fallback;
}

export async function getSettings(): Promise<Record<string, string>> {
  const rows = await all<{ key: string; value: string }>("SELECT key, value FROM settings");
  const out: Record<string, string> = {};
  for (const r of rows) out[r.key] = r.value;
  return out;
}

export async function setSetting(key: string, value: string) {
  await run(
    "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    key,
    value,
  );
}

export function parseJson<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}
