"use client";

import { useId, useState } from "react";
import type { Policy } from "@/config/policy";
import { parseAmount, toman, toPersianDigits } from "@/lib/format";
import { quote } from "@/lib/money";

/** The same arithmetic as the listing form, before the owner commits to anything. */
export function EarningsCalculator({ policy }: { policy: Policy }) {
  const id = useId();
  const [value, setValue] = useState("۱۵٬۰۰۰٬۰۰۰");
  const [rent, setRent] = useState("۳٬۰۰۰٬۰۰۰");
  const amounts = { value: parseAmount(value), rent: parseAmount(rent) };
  const price = amounts.value && amounts.rent ? quote(amounts.value, amounts.rent, policy) : null;
  const problem = !amounts.value || !amounts.rent ? "هر دو مبلغ را به تومان بنویسید."
    : amounts.rent < policy.minRent ? `اجاره باید حداقل ${toman(policy.minRent)} باشد.`
      : amounts.value <= amounts.rent ? "ارزش لباس باید از اجاره بیشتر باشد." : "";
  return (
    <div className="panel stack">
      <div className="two">
        <div className="field">
          <label htmlFor={`${id}-value`}>ارزش لباس (تومان)</label>
          <input id={`${id}-value`} className="input" inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value)} />
          <p className="small muted">{amounts.value ? toman(amounts.value) : "قیمتی که امروز می‌شود آن را فروخت."}</p>
        </div>
        <div className="field">
          <label htmlFor={`${id}-rent`}>اجاره برای یک مراسم (تومان)</label>
          <input id={`${id}-rent`} className="input" inputMode="numeric" value={rent} onChange={(e) => setRent(e.target.value)} />
          <p className="small muted">{amounts.rent ? toman(amounts.rent) : `حداقل ${toman(policy.minRent)}`}</p>
        </div>
      </div>
      <div aria-live="polite">
        {price && !problem ? (
          <ul className="facts">
            <li><strong>{toman(price.rent - price.commission)}</strong><span className="muted small">از هر اجاره به شما می‌رسد</span></li>
            <li><strong>{toman((price.rent - price.commission) * 3)}</strong><span className="muted small">اگر {toPersianDigits(3)} بار اجاره برود</span></li>
            <li><strong>{toman(price.deposit)}</strong><span className="muted small">ودیعه‌ای که اجاره‌کننده می‌گذارد</span></li>
          </ul>
        ) : <p className="error">{problem}</p>}
      </div>
    </div>
  );
}
