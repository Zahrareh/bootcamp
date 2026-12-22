import type { Policy } from "../config/policy.ts";

const DEPOSIT_STEP = 10_000;

export type Quote = { rent: number; deposit: number; commission: number };

export function quote(value: number, rent: number, policy: Policy): Quote {
  return {
    rent,
    deposit: Math.ceil((value * policy.depositPercent) / 100 / DEPOSIT_STEP) * DEPOSIT_STEP,
    commission: Math.floor((rent * policy.commissionPercent) / 100),
  };
}

export function lateFee(rent: number, lateDays: number, policy: Policy): number {
  return Math.floor((rent * policy.lateFeePercentPerDay) / 100) * Math.max(0, lateDays);
}

export function damageAmount(value: number, kind: string, policy: Policy): number {
  const found = policy.damageKinds.find((item) => item.key === kind);
  return found ? Math.floor((value * found.percentOfValue) / 100) : 0;
}

/** Splits what the renter paid. The three parts always add up to rent + deposit. */
export function split({ rent, deposit, commission }: Quote, charges: number) {
  const deduction = Math.min(deposit, Math.max(0, charges));
  return {
    deduction,
    toOwner: rent - commission + deduction,
    toRenter: deposit - deduction,
    toPlatform: commission,
  };
}
