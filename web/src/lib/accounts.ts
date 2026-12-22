import { createHash, randomBytes, randomInt, randomUUID } from "node:crypto";
import { supportPhone } from "../config/brand.ts";
import { db } from "./db.ts";
import { RuleError } from "./rentals.ts";
import type { User } from "./store.ts";

const CODE_MINUTES = 5;
const MAX_ATTEMPTS = 5;
export const SESSION_DAYS = 30;

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export function findUser(phone: string): User | null {
  const row = db().prepare("SELECT * FROM users WHERE phone = ?").get(phone);
  return row ? ({ ...row } as User) : null;
}

export function saveUser(phone: string, name: string): User {
  db().prepare("INSERT INTO users VALUES (?,?,?,?) ON CONFLICT(phone) DO NOTHING")
    .run(randomUUID(), phone, name, phone === supportPhone ? 1 : 0);
  return findUser(phone)!;
}

export function createCode(phone: string, now: number): string {
  const code = String(randomInt(10_000, 100_000));
  db().prepare("INSERT OR REPLACE INTO login_codes VALUES (?,?,?,0)").run(phone, code, now + CODE_MINUTES * 60_000);
  return code;
}

export function checkCode(phone: string, code: string, now: number): void {
  const row = db().prepare("SELECT code, expires_at, attempts FROM login_codes WHERE phone = ?").get(phone);
  if (!row || Number(row.expires_at) < now || Number(row.attempts) >= MAX_ATTEMPTS) {
    throw new RuleError("این کد دیگر معتبر نیست. کد تازه بگیرید.", "code");
  }
  if (row.code !== code) {
    db().prepare("UPDATE login_codes SET attempts = attempts + 1 WHERE phone = ?").run(phone);
    throw new RuleError("کد درست نیست.", "code");
  }
}

export function openSession(phone: string, userId: string, now: number): string {
  const token = randomBytes(32).toString("base64url");
  db().prepare("DELETE FROM login_codes WHERE phone = ?").run(phone);
  db().prepare("INSERT INTO sessions VALUES (?,?,?)").run(hash(token), userId, now + SESSION_DAYS * 86_400_000);
  return token;
}

export function userOfSession(token: string, now: number): User | null {
  const row = db().prepare(`SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token = ? AND s.expires_at > ?`).get(hash(token), now);
  return row ? ({ ...row } as User) : null;
}

export function closeSession(token: string): void {
  db().prepare("DELETE FROM sessions WHERE token = ?").run(hash(token));
}
