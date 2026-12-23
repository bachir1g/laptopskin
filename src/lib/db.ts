import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { SCHEMA_SQL } from "./schema";
import { SEED_VERSION, applySeedUpdates, seedDatabase } from "./seed";

type SQLInput = string | number | bigint | null | Uint8Array;

const globalForDb = globalThis as unknown as { __lamsaDb?: DatabaseSync };

let seedChecked = false;

function ensureSeedVersion(db: DatabaseSync) {
  if (seedChecked) return;
  seedChecked = true;
  const version = db.prepare("SELECT value FROM settings WHERE key = 'seed_version'").get() as
    | { value: string }
    | undefined;
  if (Number(version?.value ?? 0) < SEED_VERSION) applySeedUpdates(db);
}

function migrate(db: DatabaseSync) {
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

function createDb(): DatabaseSync {
  const dataDir = process.env.DATA_DIR || path.join(process.cwd(), "storage");
  fs.mkdirSync(dataDir, { recursive: true });
  const file = path.join(dataDir, "lamsa.db");
  const db = new DatabaseSync(file);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(SCHEMA_SQL);
  migrate(db);
  const row = db.prepare("SELECT COUNT(*) AS c FROM brands").get() as { c: number };
  if (row.c === 0) seedDatabase(db);
  return db;
}

export function getDb(): DatabaseSync {
  if (!globalForDb.__lamsaDb) globalForDb.__lamsaDb = createDb();
  ensureSeedVersion(globalForDb.__lamsaDb);
  return globalForDb.__lamsaDb;
}

export function all<T = Record<string, unknown>>(sql: string, ...params: SQLInput[]): T[] {
  return getDb().prepare(sql).all(...params) as T[];
}

export function get<T = Record<string, unknown>>(sql: string, ...params: SQLInput[]): T | undefined {
  return getDb().prepare(sql).get(...params) as T | undefined;
}

export function run(sql: string, ...params: SQLInput[]) {
  return getDb().prepare(sql).run(...params);
}

export function tx<T>(fn: () => T): T {
  const db = getDb();
  db.exec("BEGIN");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function getSetting(key: string, fallback = ""): string {
  const row = get<{ value: string }>("SELECT value FROM settings WHERE key = ?", key);
  return row?.value ?? fallback;
}

export function getSettings(): Record<string, string> {
  const rows = all<{ key: string; value: string }>("SELECT key, value FROM settings");
  const out: Record<string, string> = {};
  for (const r of rows) out[r.key] = r.value;
  return out;
}

export function setSetting(key: string, value: string) {
  run(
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
