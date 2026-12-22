import type { Metadata } from "next";
import Link from "next/link";
import { Field } from "@/components/form";
import { Notice } from "@/components/states";
import { GarmentCard } from "@/components/ui";
import { brand } from "@/config/brand";
import { policy } from "@/config/policy";
import { addDays, dayLabel, dayOf, dayRange, isDay } from "@/lib/dates";
import { toPersianDigits } from "@/lib/format";
import { jsonLd, pageMetadata } from "@/lib/seo";
import { currentUser } from "@/lib/session";
import { HORIZON_DAYS, listGarments } from "@/lib/store";

export const dynamic = "force-dynamic";

const description = "لباس مجلسی زنانه را برای یک مراسم از کمد یک نفر دیگر اجاره کنید. ودیعه برمی‌گردد و خسارت از قبل جدول روشن دارد.";

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ size?: string; day?: string }> }): Promise<Metadata> {
  const query = await searchParams;
  // Filtered views are the same catalog; only the plain one should be indexed.
  return { ...pageMetadata({ description, path: "/" }), ...(query.size || query.day ? { robots: { index: false, follow: true } } : {}) };
}

const n = toPersianDigits;

export default async function Home({ searchParams }: { searchParams: Promise<{ size?: string; day?: string }> }) {
  const query = await searchParams;
  const now = Date.now();
  const today = dayOf(now);
  const size = Number(query.size) || undefined;
  const day = query.day && isDay(query.day) ? query.day : undefined;
  const filtered = Boolean(size || day);
  const garments = listGarments({ size, day }, now);
  const user = await currentUser();
  return (
    <div className="page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({
        "@context": "https://schema.org", "@type": "WebSite", name: brand.name, description, inLanguage: "fa-IR",
      }) }} />
      {user ? (
        <div className="section-head">
          <div className="stack-small">
            <h1>{brand.tagline}</h1>
            <p className="muted">لباسی برای مراسم بعدی پیدا کنید، یا لباس خودتان را بگذارید.</p>
          </div>
          <Link className="button quiet" href="/garments/new">لباسم را ثبت می‌کنم</Link>
        </div>
      ) : (
        <>
          <section className="hero">
            <div className="hero-copy">
              <p className="eyebrow">اجاره‌ی لباس مجلسی زنانه</p>
              <h1 className="display">{brand.tagline}</h1>
              <p className="lead">
                لباسی که فقط یک شب لازمش دارید را از کمد یک نفر دیگر اجاره کنید؛ یا لباسی که در کمدتان مانده، برایتان درآمد بسازد.
              </p>
              <div className="row">
                <Link className="button" href="#garments">دیدن لباس‌ها</Link>
                <Link className="button quiet" href="/lend">لباسم را اجاره می‌دهم</Link>
              </div>
            </div>
            <aside className="hero-card" aria-label="قانون‌های اصلی">
              <p className="eyebrow">قبل از اجاره همه‌چیز روشن است</p>
              <ul className="facts">
                <li><strong>ودیعه کامل برمی‌گردد</strong><span>{n(policy.depositPercent)}٪ ارزش لباس، اگر سالم برگردد.</span></li>
                <li><strong>خسارت با جدول ثابت</strong><span>مبلغ هر نوع آسیب را از قبل می‌بینید و حق اعتراض دارید.</span></li>
                <li><strong>تحویل با کد</strong><span>تا خودتان کد را ندهید، لباس تحویل‌شده حساب نمی‌شود.</span></li>
              </ul>
              <Link className="button light" href="/how-it-works">چطور کار می‌کند؟</Link>
            </aside>
          </section>
          <section className="section" aria-labelledby="steps-title">
            <h2 id="steps-title" className="visually-hidden">مراحل اجاره</h2>
            <ol className="steps">
              <li><h3>لباس و روز را انتخاب کنید</h3><p className="muted small">سایز و روز مراسم را بزنید تا فقط لباس‌های آزاد را ببینید.</p></li>
              <li><h3>صاحب لباس تایید می‌کند</h3><p className="muted small">تا تایید نشده پولی نمی‌دهید. جواب حداکثر {n(policy.approvalHours)} ساعت طول می‌کشد.</p></li>
              <li><h3>بپوشید و برگردانید</h3><p className="muted small">بعد از بازگشت سالم، ودیعه کامل به حسابتان برمی‌گردد.</p></li>
            </ol>
          </section>
        </>
      )}

      <section className="section" id="garments" aria-labelledby="garments-title">
        <div className="section-head">
          <h2 id="garments-title">لباس‌های آماده‌ی اجاره</h2>
          <p className="small muted">{n(garments.length)} لباس{filtered ? " با این فیلتر" : ""}</p>
        </div>
        <form className="panel filter-bar" action="/#garments">
          <Field name="size" label="سایز" defaultValue={size} placeholder="همه‌ی سایزها"
            options={Array.from({ length: 12 }, (_, i) => 34 + i * 2).map((item) => ({ value: item, label: n(item) }))} />
          <Field name="day" label="روز مراسم" defaultValue={day} placeholder="هر روزی"
            options={dayRange(today, addDays(today, HORIZON_DAYS)).map((item) => ({ value: item, label: dayLabel(item) }))} />
          <div className="row">
            <button className="button">نمایش لباس‌ها</button>
            {filtered && <Link href="/#garments">پاک کردن فیلترها</Link>}
          </div>
        </form>
        {garments.length > 0 ? (
          <div className="garments">{garments.map((garment) => <GarmentCard key={garment.id} garment={garment} />)}</div>
        ) : filtered ? (
          <Notice title="لباسی با این سایز و روز پیدا نشد"
            actions={<Link className="button quiet" href="/#garments">دیدن همه‌ی لباس‌ها</Link>}>
            روز دیگری را امتحان کنید یا فیلتر سایز را بردارید.
          </Notice>
        ) : (
          <Notice title="هنوز لباسی ثبت نشده است"
            actions={<Link className="button" href="/garments/new">اولین لباس را ثبت کنید</Link>}>
            اولین نفری باشید که لباس مجلسی‌اش را اجاره می‌دهد.
          </Notice>
        )}
      </section>

      {!user && (
        <section className="cta-band">
          <div className="stack-small">
            <h2>لباس مجلسی‌تان در کمد مانده؟</h2>
            <p>هر بار که اجاره برود، {n(100 - policy.commissionPercent)}٪ اجاره به شما می‌رسد و ودیعه از لباستان محافظت می‌کند.</p>
          </div>
          <Link className="button light" href="/lend">درآمد لباسم را حساب کن</Link>
        </section>
      )}
    </div>
  );
}
