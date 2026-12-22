import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RequestForm } from "@/components/request-form";
import { Amounts, Rules } from "@/components/ui";
import { policy } from "@/config/policy";
import { rules } from "@/config/text";
import { dayOf, dayRange, daysBetween, isDay, type Day } from "@/lib/dates";
import { toman, toPersianDigits } from "@/lib/format";
import { quote } from "@/lib/money";
import { pageMetadata } from "@/lib/seo";
import { currentUser } from "@/lib/session";
import { getGarment, HORIZON_DAYS, sweep, unavailableDays } from "@/lib/store";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ start?: string; end?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const garment = getGarment(id);
  if (!garment || garment.removed) return { title: "لباس پیدا نشد" };
  return pageMetadata({
    title: `اجاره‌ی ${garment.title}، سایز ${toPersianDigits(garment.size)}`,
    description: `${garment.title} برای یک مراسم: اجاره ${toman(garment.rent)}، با ودیعه‌ای که بعد از بازگشت سالم کامل برمی‌گردد.`,
    path: `/garments/${garment.id}`,
    images: garment.photos.slice(0, 1).map((photo) => ({ url: `/photos/${photo}`, alt: garment.title })),
  });
}

/** Dates chosen before logging in come back in the URL; keep them only if they are still free. */
function initialRange(start: string | undefined, end: string | undefined, today: Day, unavailable: Day[]): Day[] {
  if (!start || !end || !isDay(start) || !isDay(end) || start < today || end < start) return [];
  if (daysBetween(start, end) >= policy.maxRentalDays) return [];
  return dayRange(start, end).some((day) => unavailable.includes(day)) ? [] : [start, end];
}

export default async function GarmentPage({ params, searchParams }: Props) {
  const now = Date.now();
  sweep(now);
  const garment = getGarment((await params).id);
  if (!garment || garment.removed) notFound();
  const { start, end } = await searchParams;
  const user = await currentUser();
  const today = dayOf(now);
  const unavailable = unavailableDays(garment, now);
  const price = quote(garment.value, garment.rent, policy);
  return (
    <div className="stack">
      <Link className="back-link" href="/#garments">همه‌ی لباس‌ها</Link>
      <div className="split">
        <ul className="gallery" aria-label="عکس‌های لباس">
          {garment.photos.map((photo, index) => (
            <li key={photo}><img src={`/photos/${photo}`} alt={`${garment.title}، عکس ${toPersianDigits(index + 1)}`} /></li>
          ))}
        </ul>
        <div className="stack-large sticky-side">
          <div className="stack-small">
            <h1>{garment.title}</h1>
            <p className="muted">
              سایز {toPersianDigits(garment.size)}، از کمد {garment.owner_name}، ارزش {toman(garment.value)}
            </p>
          </div>
          <Amounts rows={[
            { label: "اجاره برای یک مراسم", amount: price.rent },
            { label: "ودیعه که برمی‌گردد", amount: price.deposit },
            { label: "جمع پرداخت", amount: price.rent + price.deposit, total: true },
          ]} />
          {garment.flaws && <div className="info-box"><h2 className="label">ایرادهای فعلی</h2><p>{garment.flaws}</p></div>}
          {garment.owner_id === user?.id ? (
            <div className="panel row between">
              <p>این لباس خودتان است.</p>
              <Link className="button quiet" href={`/garments/${garment.id}/edit`}>ویرایش</Link>
            </div>
          ) : (
            <div className="panel">
              <RequestForm garmentId={garment.id} today={today} horizon={HORIZON_DAYS} loggedIn={Boolean(user)}
                unavailable={unavailable} maxDays={policy.maxRentalDays}
                initial={initialRange(start, end, today, unavailable)} />
            </div>
          )}
          <section className="stack-small">
            <h2>قانون‌های این لباس</h2>
            <Rules items={rules(policy, garment.value, price.deposit)} />
            <Link className="small" href="/rules">همه‌ی قانون‌ها و هزینه‌ها</Link>
          </section>
        </div>
      </div>
    </div>
  );
}
