import Link from "next/link";
import { Field } from "@/components/form";
import { GarmentCard } from "@/components/ui";
import { brand } from "@/config/brand";
import { addDays, dayLabel, dayOf, dayRange, isDay } from "@/lib/dates";
import { toPersianDigits } from "@/lib/format";
import { HORIZON_DAYS, listGarments } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ size?: string; day?: string }> }) {
  const query = await searchParams;
  const now = Date.now();
  const today = dayOf(now);
  const size = Number(query.size) || undefined;
  const day = query.day && isDay(query.day) ? query.day : undefined;
  const garments = listGarments({ size, day }, now);
  return (
    <div className="stack-large">
      <div className="row between">
        <div>
          <h1>{brand.tagline}</h1>
          <p className="muted">لباس را از کمد یک نفر دیگر اجاره کنید، یا لباس خودتان را بگذارید.</p>
        </div>
        <Link className="button" href="/garments/new">لباسم را ثبت می‌کنم</Link>
      </div>
      <form className="panel two" style={{ alignItems: "end" }}>
        <Field name="size" label="سایز" defaultValue={size} placeholder="همه‌ی سایزها"
          options={Array.from({ length: 12 }, (_, i) => 34 + i * 2).map((item) => ({ value: item, label: toPersianDigits(item) }))} />
        <Field name="day" label="روز مراسم" defaultValue={day} placeholder="هر روزی"
          options={dayRange(today, addDays(today, HORIZON_DAYS)).map((item) => ({ value: item, label: dayLabel(item) }))} />
        <button className="button quiet">نمایش لباس‌ها</button>
      </form>
      {garments.length > 0 ? (
        <div className="garments">{garments.map((garment) => <GarmentCard key={garment.id} garment={garment} />)}</div>
      ) : (
        <div className="panel stack">
          <p>{size || day ? "لباسی با این سایز و روز پیدا نشد." : "هنوز لباسی ثبت نشده است."}</p>
          <p>{size || day ? <Link href="/">دیدن همه‌ی لباس‌ها</Link> : <Link href="/garments/new">اولین لباس را ثبت کنید</Link>}</p>
        </div>
      )}
    </div>
  );
}
