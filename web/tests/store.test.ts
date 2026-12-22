import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

process.env.DB_PATH = ":memory:";
const { policy } = await import("../src/config/policy.ts");
const { supportPhone } = await import("../src/config/brand.ts");
const { addDays, dayOf } = await import("../src/lib/dates.ts");
const { db } = await import("../src/lib/db.ts");
const { settlement } = await import("../src/lib/rentals.ts");
const { photoType } = await import("../src/lib/photos.ts");
const store = await import("../src/lib/store.ts");
const accounts = await import("../src/lib/accounts.ts");

const HOUR = 3_600_000;
const NOW = Date.parse("2026-12-22T08:00:00Z");
const day = (count: number) => addDays(dayOf(NOW), count);
const fields = { title: "پیراهن شب", size: 38, value: 10_000_000, rent: 2_000_000, flaws: "", blocked: [] as string[] };
const defaults = structuredClone(policy);

const owner = accounts.saveUser("09121111111", "سارا");
const renter = accounts.saveUser("09122222222", "مریم");
const other = accounts.saveUser("09123333333", "نگار");
const support = accounts.saveUser(supportPhone, "پشتیبانی");
let garment = "";
let photo = 0;
const photos = (count: number) => Array.from({ length: count }, () => `p${photo++}`);

beforeEach(() => {
  Object.assign(policy, structuredClone(defaults));
  db().exec("DELETE FROM events; DELETE FROM photos; DELETE FROM rentals; DELETE FROM garments;");
  garment = store.createGarment(owner.id, crypto.randomUUID(), fields, photos(2), NOW);
});

const request = (user = renter, start = 5, end = 7, now = NOW) =>
  store.requestRental(garment, user.id, day(start), day(end), now);
const read = (id: string, now = NOW, user = support) => store.getRental(id, user, now)!.rental;
const refused = (work: () => void, text: RegExp) => assert.throws(work, { message: text });

function handedOver(now = NOW) {
  const id = request();
  store.act(id, owner, "approve", {}, [], now);
  store.act(id, renter, "pay", {}, [], now);
  const { handover_code: code } = read(id, now, renter);
  store.act(id, owner, "handOver", { code }, photos(2), now);
  return id;
}
function returned(late = 0) {
  const id = handedOver();
  const now = NOW + (7 + late) * 24 * HOUR;
  store.act(id, renter, "giveBack", {}, photos(1), now);
  return { id, now };
}
function balanced(id: string, now: number) {
  const rental = read(id, now);
  const parts = settlement(rental);
  assert.equal(rental.status, "settled");
  assert.equal(parts.toOwner + parts.toRenter + parts.toPlatform, rental.rent + rental.deposit);
  return parts;
}

test("the main path ends in a balanced settlement", () => {
  const { id, now } = returned();
  store.act(id, owner, "confirmSound", {}, [], now);
  assert.deepEqual(balanced(id, now), { deduction: 0, toOwner: 1_700_000, toRenter: 5_000_000, toPlatform: 300_000 });
});

test("handover needs the renter's code and two photos", () => {
  const id = request();
  store.act(id, owner, "approve", {}, [], NOW);
  store.act(id, renter, "pay", {}, [], NOW);
  refused(() => store.act(id, owner, "handOver", { code: "0" }, photos(2), NOW), /کد تحویل/);
  const { handover_code: code } = read(id, NOW, renter);
  refused(() => store.act(id, owner, "handOver", { code }, photos(1), NOW), /۲ عکس/);
  assert.equal(read(id, NOW, owner).handover_code, "");
});

test("case 1: approving one request rejects overlapping ones, buffer included", () => {
  const first = request();
  const overlapping = request(other, 9, 10);
  store.act(first, owner, "approve", {}, [], NOW);
  assert.equal(read(overlapping).status, "rejected");
  refused(() => request(other, 9, 10), /آزاد نیست/);
  refused(() => request(other, 2, 3), /آزاد نیست/);
  assert.ok(request(other, 10, 11));
});

test("case 2: owners cannot rent their own garment", () => refused(() => request(owner), /خودتان/));

test("case 3: an unanswered request expires and frees the days", () => {
  const id = request();
  assert.equal(read(id, NOW + 24 * HOUR - 1).status, "requested");
  assert.equal(read(id, NOW + 24 * HOUR).status, "expired");
  refused(() => store.act(id, owner, "approve", {}, [], NOW + 25 * HOUR), /عوض شده/);
  const unpaid = request(renter, 5, 7, NOW + 25 * HOUR);
  store.act(unpaid, owner, "approve", {}, [], NOW + 25 * HOUR);
  assert.equal(read(unpaid, NOW + 37 * HOUR).status, "expired");
});

test("case 4: late return charges a daily fee", () => {
  const { id, now } = returned(3);
  assert.equal(read(id, now).late_fee, 600_000);
  store.act(id, owner, "confirmSound", {}, [], now);
  assert.equal(balanced(id, now).toRenter, 4_400_000);
});

test("case 5: a silent owner means the garment was fine", () => {
  const { id, now } = returned();
  assert.equal(balanced(id, now + 48 * HOUR).deduction, 0);
});

test("case 6: a policy change leaves open rentals alone", () => {
  const id = request();
  policy.depositPercent = 80;
  policy.cleaningBy = "owner";
  const saved = read(id);
  assert.equal(saved.deposit, 5_000_000);
  assert.equal(saved.policy.cleaningBy, "renter");
});

test("the owner can be made responsible for cleaning by policy alone", () => {
  const strict = handedOver();
  refused(() => store.act(strict, renter, "giveBack", {}, [], NOW), /رسید خشکشویی/);
  store.act(strict, renter, "giveBack", {}, photos(1), NOW);
  store.act(strict, owner, "confirmSound", {}, [], NOW);
  policy.cleaningBy = "owner";
  const relaxed = handedOver();
  store.act(relaxed, renter, "giveBack", {}, [], NOW);
  assert.equal(read(relaxed).status, "returned");
});

test("case 7: editing a garment keeps the amounts of open rentals", () => {
  const id = request();
  store.updateGarment(garment, owner.id, { ...fields, value: 40_000_000, rent: 9_000_000 });
  assert.equal(read(id).rent, 2_000_000);
  assert.equal(read(id).deposit, 5_000_000);
});

test("case 8: a garment with an open rental cannot be removed", () => {
  const id = request();
  refused(() => store.removeGarment(garment, owner.id, NOW), /باز دارد/);
  store.act(id, renter, "cancel", {}, [], NOW);
  store.removeGarment(garment, owner.id, NOW);
  assert.equal(store.listGarments({}, NOW).length, 0);
});

test("case 9: repeating a click changes nothing", () => {
  const key = crypto.randomUUID();
  const first = store.createGarment(owner.id, key, fields, photos(2), NOW);
  assert.equal(store.createGarment(owner.id, key, fields, photos(2), NOW), first);
  const id = request();
  refused(() => request(), /منتظر جواب/);
  store.act(id, owner, "approve", {}, [], NOW);
  refused(() => store.act(id, owner, "approve", {}, [], NOW), /عوض شده|تداخل/);
  assert.equal(store.getRental(id, owner, NOW)!.events.length, 2);
});

test("case 10: files that are not photos are refused", () => {
  assert.equal(photoType(Buffer.from("<svg onload=alert(1)>")), null);
  assert.equal(photoType(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), "jpg");
});

test("case 11: a garment that never comes back costs the whole deposit", () => {
  const id = handedOver();
  refused(() => store.act(id, support, "closeLost", {}, [], NOW + 13 * 24 * HOUR), /عوض شده/);
  const now = NOW + 14 * 24 * HOUR;
  assert.equal(store.listForSupport(now).length, 1);
  store.act(id, support, "closeLost", {}, [], now);
  assert.equal(balanced(id, now).toRenter, 0);
});

test("damage follows the fixed table and silence accepts it", () => {
  const { id, now } = returned();
  store.act(id, owner, "reportDamage", { damageKind: "repair", note: "درز پهلو باز شده" }, photos(1), now);
  assert.equal(balanced(id, now + 48 * HOUR).deduction, 2_500_000);
});

test("a total loss never exceeds the deposit", () => {
  const { id, now } = returned();
  store.act(id, owner, "reportDamage", { damageKind: "lost", note: "پارچه سوخته است" }, photos(1), now);
  store.act(id, renter, "acceptDamage", {}, [], now);
  assert.equal(balanced(id, now).deduction, 5_000_000);
});

test("an objection goes to support, who sets the amount", () => {
  const { id, now } = returned();
  store.act(id, owner, "reportDamage", { damageKind: "stain", note: "لکه روی دامن" }, photos(1), now);
  store.act(id, renter, "object", { note: "لکه از قبل بود" }, [], now);
  refused(() => store.act(id, owner, "resolve", { amount: 1, note: "به نفع خودم" }, [], now), /اجازه/);
  refused(() => store.act(id, support, "resolve", { amount: 6_000_000, note: "بیشتر از ودیعه" }, [], now), /ودیعه/);
  store.act(id, support, "resolve", { amount: 500_000, note: "نصف هزینه" }, [], now);
  assert.equal(balanced(id, now).deduction, 500_000);
});

test("a false return can be disputed", () => {
  const { id, now } = returned();
  store.act(id, owner, "notReceived", {}, [], now);
  assert.equal(read(id, now + 100 * HOUR).status, "disputed");
});

test("outsiders see neither the rental nor its photos", () => {
  const id = handedOver();
  assert.equal(store.getRental(id, other, NOW), null);
  refused(() => store.act(id, other, "cancel", {}, [], NOW), /پیدا نشد/);
  const [{ name }] = store.getRental(id, owner, NOW)!.photos;
  assert.equal(store.canSeePhoto(name, other), false);
  assert.equal(store.canSeePhoto(name, null), false);
  assert.equal(store.canSeePhoto(name, renter), true);
});

test("login codes expire and stop after five wrong tries", () => {
  const code = accounts.createCode(renter.phone, NOW);
  assert.throws(() => accounts.checkCode(renter.phone, code, NOW + 6 * 60_000));
  for (let i = 0; i < 5; i++) assert.throws(() => accounts.checkCode(renter.phone, "0", NOW));
  assert.throws(() => accounts.checkCode(renter.phone, code, NOW), /معتبر/);
  const token = accounts.openSession(renter.phone, renter.id, NOW);
  assert.equal(accounts.userOfSession(token, NOW)?.id, renter.id);
  accounts.closeSession(token);
  assert.equal(accounts.userOfSession(token, NOW), null);
});
