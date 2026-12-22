import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RequestForm } from "@/components/request-form";
import { Amounts } from "@/components/ui";
import { policy } from "@/config/policy";
import { rules } from "@/config/text";
import { dayOf } from "@/lib/dates";
import { toman, toPersianDigits } from "@/lib/format";
import { quote } from "@/lib/money";
import { currentUser } from "@/lib/session";
import { getGarment, HORIZON_DAYS, sweep, unavailableDays } from "@/lib/store";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: getGarment((await params).id)?.title };
}

export default async function GarmentPage({ params }: Props) {
  const now = Date.now();
  sweep(now);
  const garment = getGarment((await params).id);
  if (!garment || garment.removed) notFound();
  const user = await currentUser();
  const price = quote(garment.value, garment.rent, policy);
  return (
    <div className="split">
      <ul className="gallery">
        {garment.photos.map((photo, index) => (
          <li key={photo}><img src={`/photos/${photo}`} alt={`${garment.title}، عکس ${toPersianDigits(index + 1)}`} /></li>
        ))}
      </ul>
      <div className="stack-large">
        <div>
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
        {garment.flaws && <div><h2>ایرادهای فعلی</h2><p>{garment.flaws}</p></div>}
        {garment.owner_id === user?.id ? (
          <div className="panel row between">
            <p>این لباس خودتان است.</p>
            <Link className="button quiet" href={`/garments/${garment.id}/edit`}>ویرایش</Link>
          </div>
        ) : (
          <div className="panel">
            <RequestForm garmentId={garment.id} today={dayOf(now)} horizon={HORIZON_DAYS}
              unavailable={unavailableDays(garment, now)} maxDays={policy.maxRentalDays} />
          </div>
        )}
        <dl className="stack">
          {rules(policy, garment.value, price.deposit).map((rule) => (
            <div key={rule.title}><dt className="label">{rule.title}</dt><dd>{rule.text}</dd></div>
          ))}
        </dl>
      </div>
    </div>
  );
}
