"use client";

import { useMemo, useState } from "react";
import { addDays, dayLabel, dayRange, jalali, monthLabel, weekday, type Day } from "@/lib/dates";
import { toPersianDigits } from "@/lib/format";

/** A Persian month grid. The parent decides what picking a day means. */
export function Calendar({ from, days, blocked, selected, onPick }: {
  from: Day; days: number; blocked: Day[]; selected: Day[]; onPick: (day: Day) => void;
}) {
  const months = useMemo(() => {
    const groups = new Map<string, Day[]>();
    for (const day of dayRange(from, addDays(from, days))) {
      const label = monthLabel(day);
      groups.set(label, [...(groups.get(label) ?? []), day]);
    }
    return [...groups];
  }, [from, days]);
  const [index, setIndex] = useState(0);
  const [label, shown] = months[index];
  return (
    <div>
      <div className="calendar-head">
        <button type="button" disabled={index === 0} onClick={() => setIndex(index - 1)}>قبلی</button>
        <strong aria-live="polite">{label}</strong>
        <button type="button" disabled={index === months.length - 1} onClick={() => setIndex(index + 1)}>بعدی</button>
      </div>
      <div className="calendar">
        {["ش", "ی", "د", "س", "چ", "پ", "ج"].map((name) => <span key={name} className="small muted" aria-hidden>{name}</span>)}
        {shown.map((day, position) => (
          <button key={day} type="button" aria-label={dayLabel(day)} aria-pressed={selected.includes(day)}
            disabled={blocked.includes(day)} onClick={() => onPick(day)}
            style={position === 0 ? { gridColumnStart: weekday(day) + 1 } : undefined}>
            {toPersianDigits(jalali(day).day)}
          </button>
        ))}
      </div>
    </div>
  );
}
