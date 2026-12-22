import assert from "node:assert/strict";
import { test } from "node:test";
import { policy } from "../src/config/policy.ts";
import { rules } from "../src/config/text.ts";
import { addDays, dayLabel, dayOf, isDay, weekday } from "../src/lib/dates.ts";
import { parseAmount, toman } from "../src/lib/format.ts";
import { lateFee, quote, split } from "../src/lib/money.ts";

test("amounts accept Persian, Arabic and Latin digits", () => {
  for (const text of ["۲٬۰۰۰٬۰۰۰", "٢٠٠٠٠٠٠", "2,000,000"]) assert.equal(parseAmount(text), 2_000_000);
  for (const text of ["", "-5", "دو میلیون"]) assert.equal(parseAmount(text), null);
  assert.equal(toman(1_250_000), "۱٬۲۵۰٬۰۰۰ تومان");
});

test("dates use the Tehran day and the Persian calendar", () => {
  assert.equal(dayOf(Date.parse("2026-12-22T21:00:00Z")), "2026-12-23");
  assert.equal(dayLabel("2026-12-22"), "۱ دی");
  assert.equal(weekday("2026-12-26"), 0);
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(isDay("2026-02-30"), false);
});

test("the deposit rounds up and the commission rounds down", () => {
  assert.deepEqual(quote(12_345_678, 2_000_001, policy), {
    rent: 2_000_001, deposit: 6_180_000, commission: 300_000,
  });
});

test("every split adds up to what the renter paid", () => {
  const paid = quote(12_345_678, 2_345_671, policy);
  for (const charges of [0, 1, 999_999, paid.deposit, paid.deposit * 3]) {
    const parts = split(paid, charges);
    assert.equal(parts.toOwner + parts.toRenter + parts.toPlatform, paid.rent + paid.deposit);
    assert.ok(parts.toRenter >= 0);
  }
  assert.equal(lateFee(2_000_000, 3, policy), 600_000);
});

test("the wording follows the policy", () => {
  const cleaning = (cleaningBy: "renter" | "owner") =>
    rules({ ...policy, cleaningBy }, 10_000_000, 5_000_000).find((rule) => rule.title === "خشکشویی")!.text;
  assert.match(cleaning("renter"), /با اجاره‌کننده است/);
  assert.match(cleaning("owner"), /با صاحب لباس است/);
  assert.doesNotMatch(rules(policy, 10_000_000, 5_000_000).at(-1)!.text, /۱۰٬۰۰۰٬۰۰۰/);
});
