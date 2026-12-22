/**
 * Every business rule that may change lives here.
 *
 * A rental stores a copy of the policy when it is requested, so an edit here
 * affects new requests only.
 */
export type DamageKind = { key: string; label: string; percentOfValue: number };

export type Policy = {
  depositPercent: number;
  commissionPercent: number;
  minRent: number;
  cleaningBy: "renter" | "owner";
  lateFeePercentPerDay: number;
  lostAfterLateDays: number;
  maxRentalDays: number;
  bufferDays: number;
  approvalHours: number;
  paymentHours: number;
  inspectionHours: number;
  objectionHours: number;
  damageKinds: DamageKind[];
};

export const policy: Policy = {
  depositPercent: 50,
  commissionPercent: 15,
  minRent: 2_000_000,
  cleaningBy: "renter",
  lateFeePercentPerDay: 10,
  lostAfterLateDays: 7,
  maxRentalDays: 4,
  bufferDays: 2,
  approvalHours: 24,
  paymentHours: 12,
  inspectionHours: 48,
  objectionHours: 48,
  damageKinds: [
    { key: "stain", label: "لکه‌ای که با خشکشویی می‌رود", percentOfValue: 10 },
    { key: "repair", label: "پارگی یا خرابی قابل تعمیر", percentOfValue: 25 },
    { key: "lost", label: "غیرقابل استفاده یا گم‌شده", percentOfValue: 100 },
  ],
};
