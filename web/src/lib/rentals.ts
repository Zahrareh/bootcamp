import type { Policy } from "../config/policy.ts";
import { addDays, dayOf, daysBetween, type Day } from "./dates.ts";
import { damageAmount, lateFee, split } from "./money.ts";

export type Status =
  | "requested" | "approved" | "paid" | "handed_over" | "returned"
  | "damage_reported" | "disputed" | "settled" | "rejected" | "expired" | "cancelled";

export type Role = "owner" | "renter" | "support";

export type Rental = {
  id: string;
  garment_id: string;
  owner_id: string;
  renter_id: string;
  start_date: Day;
  end_date: Day;
  status: Status;
  status_at: number;
  policy: Policy;
  value: number;
  rent: number;
  deposit: number;
  commission: number;
  handover_code: string;
  returned_on: Day | null;
  damage_kind: string | null;
  damage_amount: number;
  damage_note: string | null;
  objection: string | null;
  resolution: string | null;
  late_fee: number;
};

export type Action =
  | "approve" | "reject" | "cancel" | "pay" | "handOver" | "giveBack" | "confirmSound"
  | "reportDamage" | "notReceived" | "acceptDamage" | "object" | "resolve" | "closeLost";

export type Input = {
  code?: string;
  photoCount?: number;
  damageKind?: string;
  note?: string;
  amount?: number | null;
};

/** A refusal the user can read. */
export class RuleError extends Error {
  field?: string;
  constructor(message: string, field?: string) {
    super(message);
    this.field = field;
  }
}

/** Statuses in which the garment is promised to someone. */
export const HOLDING: Status[] = ["approved", "paid", "handed_over", "returned", "damage_reported", "disputed"];
export const OPEN: Status[] = ["requested", ...HOLDING];

const RULES: Record<Action, { from: Status[]; by: Role[] }> = {
  approve: { from: ["requested"], by: ["owner"] },
  reject: { from: ["requested"], by: ["owner"] },
  cancel: { from: ["requested", "approved", "paid"], by: ["owner", "renter"] },
  pay: { from: ["approved"], by: ["renter"] },
  handOver: { from: ["paid"], by: ["owner"] },
  giveBack: { from: ["handed_over"], by: ["renter"] },
  confirmSound: { from: ["returned"], by: ["owner"] },
  reportDamage: { from: ["returned"], by: ["owner"] },
  notReceived: { from: ["returned"], by: ["owner"] },
  acceptDamage: { from: ["damage_reported"], by: ["renter"] },
  object: { from: ["damage_reported"], by: ["renter"] },
  resolve: { from: ["disputed"], by: ["support"] },
  closeLost: { from: ["handed_over"], by: ["support"] },
};

export function lateDays(rental: Rental, today: Day): number {
  return Math.max(0, daysBetween(rental.end_date, rental.returned_on ?? today));
}

export function allowedActions(rental: Rental, role: Role, today: Day): Action[] {
  return (Object.keys(RULES) as Action[]).filter((action) => {
    const rule = RULES[action];
    if (!rule.from.includes(rental.status) || !rule.by.includes(role)) return false;
    // An owner turns a new request down with "reject".
    if (action === "cancel" && role === "owner" && rental.status === "requested") return false;
    return action !== "closeLost" || lateDays(rental, today) >= rental.policy.lostAfterLateDays;
  });
}

function requireNote(note: string | undefined): string {
  const text = note?.trim() ?? "";
  if (text.length < 5) throw new RuleError("یک توضیح کوتاه بنویسید.", "note");
  if (text.length > 500) throw new RuleError("توضیح باید کمتر از ۵۰۰ حرف باشد.", "note");
  return text;
}

/** Returns the fields an action changes, or throws RuleError if it is not allowed. */
export function apply(rental: Rental, action: Action, role: Role, input: Input, now: number): Partial<Rental> {
  const today = dayOf(now);
  if (!RULES[action].by.includes(role)) throw new RuleError("شما اجازه‌ی این کار را ندارید.");
  if (!allowedActions(rental, role, today).includes(action)) {
    throw new RuleError("وضعیت این اجاره عوض شده است. صفحه را دوباره باز کنید.");
  }
  const to = (status: Status, fields: Partial<Rental> = {}) => ({ ...fields, status, status_at: now });

  switch (action) {
    case "approve": return to("approved");
    case "reject": return to("rejected");
    case "cancel": return to("cancelled");
    case "pay": return to("paid");
    case "handOver":
      if (input.code !== rental.handover_code) {
        throw new RuleError("کد تحویل درست نیست. آن را از اجاره‌کننده بگیرید.", "code");
      }
      if ((input.photoCount ?? 0) < 2) throw new RuleError("حداقل ۲ عکس از لباس بگذارید.", "photos");
      return to("handed_over");
    case "giveBack":
      if (rental.policy.cleaningBy === "renter" && !input.photoCount) {
        throw new RuleError("عکس رسید خشکشویی را بگذارید.", "photos");
      }
      return to("returned", {
        returned_on: today,
        late_fee: lateFee(rental.rent, lateDays(rental, today), rental.policy),
      });
    case "confirmSound": return to("settled");
    case "reportDamage": {
      const kind = rental.policy.damageKinds.find((item) => item.key === input.damageKind);
      if (!kind) throw new RuleError("نوع خسارت را انتخاب کنید.", "damageKind");
      if (!input.photoCount) throw new RuleError("حداقل یک عکس از خسارت بگذارید.", "photos");
      return to("damage_reported", {
        damage_kind: kind.key,
        damage_note: requireNote(input.note),
        damage_amount: Math.min(rental.deposit, damageAmount(rental.value, kind.key, rental.policy)),
      });
    }
    case "notReceived": return to("disputed", { damage_note: "صاحب لباس می‌گوید لباس به دستش نرسیده است." });
    case "acceptDamage": return to("settled");
    case "object": return to("disputed", { objection: requireNote(input.note) });
    case "resolve": {
      const amount = input.amount ?? null;
      if (amount === null || amount > rental.deposit) {
        throw new RuleError("مبلغ باید بین صفر و مبلغ ودیعه باشد.", "amount");
      }
      return to("settled", { damage_amount: amount, resolution: requireNote(input.note) });
    }
    case "closeLost":
      return to("settled", {
        damage_amount: rental.deposit,
        late_fee: lateFee(rental.rent, lateDays(rental, today), rental.policy),
        resolution: "لباس برنگشت و کل ودیعه به صاحب لباس رسید.",
      });
  }
}

export function deadline(rental: Rental): number | null {
  const { policy } = rental;
  const hours = {
    requested: policy.approvalHours,
    approved: policy.paymentHours,
    returned: policy.inspectionHours,
    damage_reported: policy.objectionHours,
  }[rental.status as "requested" | "approved" | "returned" | "damage_reported"];
  return hours === undefined ? null : rental.status_at + hours * 3_600_000;
}

/** What happens when nobody acted in time, or null if the deadline has not passed. */
export function applyDeadline(rental: Rental, now: number): Partial<Rental> | null {
  const due = deadline(rental);
  if (due === null || now < due) return null;
  const status = rental.status === "requested" || rental.status === "approved" ? "expired" : "settled";
  return { status, status_at: due };
}

export function settlement(rental: Rental) {
  return split(rental, rental.late_fee + rental.damage_amount);
}

/** The days a rental blocks, including cleaning time and any overdue days. */
export function heldUntil(rental: Rental, today: Day): Day {
  const end = rental.status === "handed_over" && today > rental.end_date ? today : rental.end_date;
  return addDays(end, rental.policy.bufferDays);
}

export function overlaps(rental: Rental, start: Day, end: Day, buffer: number, today: Day): boolean {
  return start <= heldUntil(rental, today) && rental.start_date <= addDays(end, buffer);
}
