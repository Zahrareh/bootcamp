import { randomInt, randomUUID } from "node:crypto";
import type { SQLInputValue } from "node:sqlite";
import { policy as currentPolicy, type Policy } from "../config/policy.ts";
import { addDays, dayOf, dayRange, daysBetween, isDay, type Day } from "./dates.ts";
import { db, transaction } from "./db.ts";
import { quote } from "./money.ts";
import {
  apply, applyDeadline, heldUntil, HOLDING, OPEN, overlaps, RuleError,
  type Action, type Input, type Rental, type Role, type Status,
} from "./rentals.ts";

export const HORIZON_DAYS = 90;

export type User = { id: string; phone: string; name: string; is_support: number };
export type Garment = {
  id: string; owner_id: string; title: string; size: number; value: number; rent: number;
  flaws: string; blocked: Day[]; removed: number; photos: string[]; owner_name: string;
};
export type GarmentFields = Pick<Garment, "title" | "size" | "value" | "rent" | "flaws" | "blocked">;
export type RentalView = Rental & {
  title: string; photo: string; owner_name: string; renter_name: string;
};
export type RentalEvent = { status: Status; actor: Role | "system"; at: number };
export type PhotoKind = "handover" | "receipt" | "damage";

const marks = (items: unknown[]) => items.map(() => "?").join(",");
const all = (sql: string, ...values: SQLInputValue[]) => db().prepare(sql).all(...values) as Record<string, never>[];
const one = (sql: string, ...values: SQLInputValue[]) => all(sql, ...values)[0];
const run = (sql: string, ...values: SQLInputValue[]) => db().prepare(sql).run(...values);

// Garments

function toGarment(row: Record<string, never>): Garment {
  const photos = all("SELECT name FROM photos WHERE garment_id = ? ORDER BY position", row.id);
  const { form_key: _, created_at: __, ...rest } = row as Record<string, unknown>;
  return { ...rest, blocked: JSON.parse(row.blocked), photos: photos.map((photo) => photo.name) } as unknown as Garment;
}

const GARMENTS = "SELECT g.*, u.name AS owner_name FROM garments g JOIN users u ON u.id = g.owner_id";

export function getGarment(id: string): Garment | null {
  const row = one(`${GARMENTS} WHERE g.id = ?`, id);
  return row ? toGarment(row) : null;
}

export function listGarments(filter: { size?: number; day?: Day; ownerId?: string }, now: number): Garment[] {
  sweep(now);
  let sql = `${GARMENTS} WHERE g.removed = 0`;
  const values: SQLInputValue[] = [];
  if (filter.size) { sql += " AND g.size = ?"; values.push(filter.size); }
  if (filter.ownerId) { sql += " AND g.owner_id = ?"; values.push(filter.ownerId); }
  const garments = all(`${sql} ORDER BY g.created_at DESC`, ...values).map(toGarment);
  const { day } = filter;
  return day ? garments.filter((garment) => !unavailableDays(garment, now).includes(day)) : garments;
}

/** Saves a garment once per form, so a double click does not create two. */
export function createGarment(ownerId: string, formKey: string, fields: GarmentFields, photos: string[], now: number): string {
  return transaction(() => {
    const existing = one("SELECT id FROM garments WHERE form_key = ? AND owner_id = ?", formKey, ownerId);
    if (existing) return existing.id;
    const id = randomUUID();
    run("INSERT INTO garments (id, owner_id, form_key, title, size, value, rent, flaws, blocked, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)",
      id, ownerId, formKey, fields.title, fields.size, fields.value, fields.rent, fields.flaws, JSON.stringify(fields.blocked), now);
    photos.forEach((name, position) => run("INSERT INTO photos VALUES (?,?,NULL,'garment',?)", name, id, position));
    return id;
  });
}

function ownGarment(id: string, ownerId: string): void {
  if (!one("SELECT id FROM garments WHERE id = ? AND owner_id = ? AND removed = 0", id, ownerId)) {
    throw new RuleError("این لباس پیدا نشد.");
  }
}

export function updateGarment(id: string, ownerId: string, fields: GarmentFields): void {
  ownGarment(id, ownerId);
  run("UPDATE garments SET title=?, size=?, value=?, rent=?, flaws=?, blocked=? WHERE id=?",
    fields.title, fields.size, fields.value, fields.rent, fields.flaws, JSON.stringify(fields.blocked), id);
}

export function removeGarment(id: string, ownerId: string, now: number): void {
  sweep(now);
  transaction(() => {
    ownGarment(id, ownerId);
    if (one(`SELECT id FROM rentals WHERE garment_id = ? AND status IN (${marks(OPEN)})`, id, ...OPEN)) {
      throw new RuleError("این لباس یک درخواست یا اجاره‌ی باز دارد. اول آن را تمام یا لغو کنید.");
    }
    run("UPDATE garments SET removed = 1 WHERE id = ?", id);
  });
}

// Rentals

const toRental = <T extends Rental>(row: Record<string, never>): T =>
  ({ ...(row as object), policy: JSON.parse(row.policy) as Policy }) as T;

const RENTALS = `SELECT r.*, g.title, o.name AS owner_name, n.name AS renter_name,
  (SELECT name FROM photos WHERE garment_id = g.id ORDER BY position LIMIT 1) AS photo
  FROM rentals r JOIN garments g ON g.id = r.garment_id
  JOIN users o ON o.id = r.owner_id JOIN users n ON n.id = r.renter_id`;

function save(rental: Rental, change: Partial<Rental>, actor: Role | "system"): void {
  const names = Object.keys(change);
  const values = Object.values(change) as SQLInputValue[];
  // The status check makes a repeated or late click change nothing.
  const result = run(`UPDATE rentals SET ${names.map((name) => `${name} = ?`).join(", ")} WHERE id = ? AND status = ?`,
    ...values, rental.id, rental.status);
  if (result.changes !== 1) throw new RuleError("وضعیت این اجاره عوض شده است. صفحه را دوباره باز کنید.");
  addEvent(rental.id, change.status!, actor, change.status_at!);
}

const addEvent = (rentalId: string, status: Status, actor: Role | "system", at: number) =>
  run("INSERT INTO events (rental_id, status, actor, at) VALUES (?,?,?,?)", rentalId, status, actor, at);

/** Applies every deadline that has passed. Runs before reads and writes, so no scheduler is needed. */
export function sweep(now: number): void {
  const waiting: Status[] = ["requested", "approved", "returned", "damage_reported"];
  transaction(() => {
    for (const row of all(`SELECT * FROM rentals WHERE status IN (${marks(waiting)})`, ...waiting)) {
      const rental = toRental(row);
      const change = applyDeadline(rental, now);
      if (change) save(rental, change, "system");
    }
  });
}

function holdingRentals(garmentId: string): Rental[] {
  return all(`SELECT * FROM rentals WHERE garment_id = ? AND status IN (${marks(HOLDING)})`, garmentId, ...HOLDING)
    .map((row) => toRental(row));
}

/** Days a renter cannot pick: the owner's own days and days held by other rentals. */
export function unavailableDays(garment: Garment, now: number): Day[] {
  const today = dayOf(now);
  const held = holdingRentals(garment.id).flatMap((rental) =>
    dayRange(addDays(rental.start_date, -currentPolicy.bufferDays), heldUntil(rental, today)));
  return [...new Set([...garment.blocked, ...held])].filter((day) => day >= today).sort();
}

export function requestRental(garmentId: string, renterId: string, start: Day, end: Day, now: number): string {
  sweep(now);
  return transaction(() => {
    const garment = getGarment(garmentId);
    if (!garment || garment.removed) throw new RuleError("این لباس دیگر در دسترس نیست.");
    if (garment.owner_id === renterId) throw new RuleError("این لباس خودتان است.");
    const today = dayOf(now);
    if (!isDay(start) || !isDay(end) || start < today || end < start || daysBetween(today, end) > HORIZON_DAYS) {
      throw new RuleError("روز تحویل و بازگشت را انتخاب کنید.", "dates");
    }
    if (daysBetween(start, end) + 1 > currentPolicy.maxRentalDays) {
      throw new RuleError("مدت اجاره بیشتر از حد مجاز است.", "dates");
    }
    const taken = unavailableDays(garment, now);
    if (dayRange(start, end).some((day) => taken.includes(day))) {
      throw new RuleError("لباس در این روزها آزاد نیست. روز دیگری انتخاب کنید.", "dates");
    }
    if (one("SELECT id FROM rentals WHERE garment_id = ? AND renter_id = ? AND status = 'requested'", garmentId, renterId)) {
      throw new RuleError("برای این لباس یک درخواست منتظر جواب دارید.");
    }
    const id = randomUUID();
    const price = quote(garment.value, garment.rent, currentPolicy);
    run(`INSERT INTO rentals (id, garment_id, owner_id, renter_id, start_date, end_date, status, status_at, policy,
      value, rent, deposit, commission, handover_code) VALUES (?,?,?,?,?,?,'requested',?,?,?,?,?,?,?)`,
      id, garmentId, garment.owner_id, renterId, start, end, now, JSON.stringify(currentPolicy),
      garment.value, price.rent, price.deposit, price.commission, String(randomInt(1000, 10_000)));
    addEvent(id, "requested", "renter", now);
    return id;
  });
}

export function roleIn(rental: Rental, user: User): Role | null {
  if (rental.owner_id === user.id) return "owner";
  if (rental.renter_id === user.id) return "renter";
  return user.is_support ? "support" : null;
}

const PHOTO_KIND: Partial<Record<Action, PhotoKind>> = {
  handOver: "handover", giveBack: "receipt", reportDamage: "damage",
};

export function act(id: string, user: User, action: Action, input: Input, photos: string[], now: number): void {
  sweep(now);
  transaction(() => {
    const row = one("SELECT * FROM rentals WHERE id = ?", id);
    const rental = row ? toRental(row) : null;
    const role = rental && roleIn(rental, user);
    if (!rental || !role) throw new RuleError("این اجاره پیدا نشد.");
    if (action === "approve") {
      const taken = holdingRentals(rental.garment_id)
        .some((other) => overlaps(other, rental.start_date, rental.end_date, rental.policy.bufferDays, dayOf(now)));
      if (taken) throw new RuleError("این تاریخ با یک اجاره‌ی دیگر تداخل دارد.");
    }
    save(rental, apply(rental, action, role, { ...input, photoCount: photos.length }, now), role);
    const kind = PHOTO_KIND[action];
    if (kind) photos.forEach((name, position) => run("INSERT INTO photos VALUES (?,NULL,?,?,?)", name, id, kind, position));
    if (action === "approve") rejectOverlapping(rental, now);
  });
}

function rejectOverlapping(approved: Rental, now: number): void {
  for (const row of all("SELECT * FROM rentals WHERE garment_id = ? AND status = 'requested'", approved.garment_id)) {
    const other = toRental(row);
    if (overlaps(approved, other.start_date, other.end_date, other.policy.bufferDays, dayOf(now))) {
      save(other, { status: "rejected", status_at: now }, "system");
    }
  }
}

/** Returns the rental only to its two parties and support. */
export function getRental(id: string, user: User, now: number) {
  sweep(now);
  const row = one(`${RENTALS} WHERE r.id = ?`, id);
  const rental = row ? toRental<RentalView>(row) : null;
  const role = rental && roleIn(rental, user);
  if (!rental || !role) return null;
  if (role !== "renter") rental.handover_code = "";
  const events = all("SELECT status, actor, at FROM events WHERE rental_id = ? ORDER BY id", id)
    .map((event) => ({ ...(event as object) })) as RentalEvent[];
  const photos = all("SELECT name, kind FROM photos WHERE rental_id = ? ORDER BY kind, position", id)
    .map((photo) => ({ ...(photo as object) })) as { name: string; kind: PhotoKind }[];
  return { rental, role, events, photos };
}

export function listRentals(user: User, as: "owner" | "renter", now: number): RentalView[] {
  sweep(now);
  return all(`${RENTALS} WHERE r.${as}_id = ? ORDER BY r.status_at DESC`, user.id).map((row) => toRental<RentalView>(row));
}

/** Disputes, and garments late enough to be treated as lost. */
export function listForSupport(now: number): RentalView[] {
  sweep(now);
  const today = dayOf(now);
  return all(`${RENTALS} WHERE r.status IN ('disputed', 'handed_over') ORDER BY r.status_at`)
    .map((row) => toRental<RentalView>(row))
    .filter((rental) => rental.status === "disputed"
      || daysBetween(rental.end_date, today) >= rental.policy.lostAfterLateDays);
}

export function canSeePhoto(name: string, user: User | null): boolean {
  const photo = one("SELECT garment_id, rental_id FROM photos WHERE name = ?", name);
  if (!photo) return false;
  if (photo.garment_id) return true;
  const rental = one("SELECT * FROM rentals WHERE id = ?", photo.rental_id);
  return Boolean(user && rental && roleIn(toRental(rental), user));
}
