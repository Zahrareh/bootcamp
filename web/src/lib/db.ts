import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";

export const dataDir = process.env.DATA_DIR ?? join(process.cwd(), "data");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, phone TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
  is_support INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS login_codes (
  phone TEXT PRIMARY KEY, code TEXT NOT NULL, expires_at INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS garments (
  id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES users(id), form_key TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL, size INTEGER NOT NULL, value INTEGER NOT NULL, rent INTEGER NOT NULL,
  flaws TEXT NOT NULL, blocked TEXT NOT NULL, removed INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS rentals (
  id TEXT PRIMARY KEY, garment_id TEXT NOT NULL REFERENCES garments(id),
  owner_id TEXT NOT NULL REFERENCES users(id), renter_id TEXT NOT NULL REFERENCES users(id),
  start_date TEXT NOT NULL, end_date TEXT NOT NULL, status TEXT NOT NULL, status_at INTEGER NOT NULL,
  policy TEXT NOT NULL, value INTEGER NOT NULL, rent INTEGER NOT NULL, deposit INTEGER NOT NULL,
  commission INTEGER NOT NULL, handover_code TEXT NOT NULL, returned_on TEXT,
  damage_kind TEXT, damage_amount INTEGER NOT NULL DEFAULT 0, damage_note TEXT,
  objection TEXT, resolution TEXT, late_fee INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS rentals_by_garment ON rentals(garment_id, status);
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY, rental_id TEXT NOT NULL REFERENCES rentals(id),
  status TEXT NOT NULL, actor TEXT NOT NULL, at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS photos (
  name TEXT PRIMARY KEY, garment_id TEXT REFERENCES garments(id), rental_id TEXT REFERENCES rentals(id),
  kind TEXT NOT NULL, position INTEGER NOT NULL
);
`;

export function openDatabase(path: string): DatabaseSync {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const database = new DatabaseSync(path);
  database.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  database.exec(SCHEMA);
  return database;
}

// Next.js reloads modules in development; keep one connection.
const shared = globalThis as { clothesDatabase?: DatabaseSync };

export function db(): DatabaseSync {
  return (shared.clothesDatabase ??= openDatabase(process.env.DB_PATH ?? join(dataDir, "app.db")));
}

export function transaction<T>(work: () => T): T {
  db().exec("BEGIN IMMEDIATE");
  try {
    const result = work();
    db().exec("COMMIT");
    return result;
  } catch (error) {
    db().exec("ROLLBACK");
    throw error;
  }
}
