"use client";

import { useState } from "react";
import { requestGarment } from "@/app/actions";
import { dayLabel, dayRange, daysBetween, type Day } from "@/lib/dates";
import { toPersianDigits } from "@/lib/format";
import { Calendar } from "./calendar";
import { FieldError, Form, Submit } from "./form";

export function RequestForm({ garmentId, today, horizon, unavailable, maxDays }: {
  garmentId: string; today: Day; horizon: number; unavailable: Day[]; maxDays: number;
}) {
  const [range, setRange] = useState<Day[]>([]);
  const [start, end = start] = range;

  function pick(day: Day) {
    const fits = range.length === 1 && day >= start && daysBetween(start, day) < maxDays
      && !dayRange(start, day).some((item) => unavailable.includes(item));
    setRange(fits ? [start, day] : [day]);
  }

  return (
    <Form action={requestGarment}>
      <input type="hidden" name="garmentId" value={garmentId} />
      <input type="hidden" name="start" value={start ?? ""} />
      <input type="hidden" name="end" value={end ?? ""} />
      <h2>چه روزهایی لازمش دارید؟</h2>
      <p className="muted">روز گرفتن و روز پس دادن را انتخاب کنید؛ حداکثر {toPersianDigits(maxDays)} روز.</p>
      <Calendar from={today} days={horizon} blocked={unavailable} selected={start ? dayRange(start, end) : []} onPick={pick} />
      <p aria-live="polite">{start ? `از ${dayLabel(start)} تا ${dayLabel(end)}` : "هنوز روزی انتخاب نشده"}</p>
      <FieldError name="dates" />
      <Submit>درخواست اجاره</Submit>
      <p className="small muted">بعد از تایید صاحب لباس پرداخت می‌کنید.</p>
    </Form>
  );
}
