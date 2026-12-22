import { toPersianDigits } from "./format.ts";

/** Days are ISO strings (2026-12-22) on the Tehran calendar. */
export type Day = string;

const MONTHS = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
  "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];

const tehranDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit",
});
const tehranTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Tehran", hour: "2-digit", minute: "2-digit",
});
const persian = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", {
  timeZone: "UTC", year: "numeric", month: "numeric", day: "numeric",
});

export const dayOf = (time: number): Day => tehranDay.format(time);

export function isDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
}

export function addDays(day: Day, count: number): Day {
  return new Date(Date.parse(`${day}T00:00:00Z`) + count * 86_400_000).toISOString().slice(0, 10);
}

export function daysBetween(from: Day, to: Day): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
}

export function dayRange(from: Day, to: Day): Day[] {
  return Array.from({ length: Math.max(0, daysBetween(from, to) + 1) }, (_, i) => addDays(from, i));
}

export function jalali(day: Day): { year: number; month: number; day: number } {
  const parts = persian.formatToParts(Date.parse(`${day}T00:00:00Z`));
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return { year: read("year"), month: read("month"), day: read("day") };
}

export const monthLabel = (day: Day): string => {
  const { year, month } = jalali(day);
  return `${MONTHS[month - 1]} ${toPersianDigits(year)}`;
};

export const dayLabel = (day: Day): string => {
  const parts = jalali(day);
  return `${toPersianDigits(parts.day)} ${MONTHS[parts.month - 1]}`;
};

export const timeLabel = (time: number): string =>
  `${dayLabel(dayOf(time))}، ساعت ${toPersianDigits(tehranTime.format(time))}`;

/** 0 is Saturday, the first day of the Iranian week. */
export const weekday = (day: Day): number => (new Date(`${day}T00:00:00Z`).getUTCDay() + 1) % 7;

/** With the year, for dates that may be far from today: "۲۴ آذر ۱۴۰۵". */
export const dateLabel = (day: Day): string => `${dayLabel(day)} ${toPersianDigits(jalali(day).year)}`;
