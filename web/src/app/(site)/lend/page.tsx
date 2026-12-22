import type { Metadata } from "next";
import Link from "next/link";
import { EarningsCalculator } from "@/components/earnings-calculator";
import { policy } from "@/config/policy";
import { toPersianDigits as n } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "لباس مجلسی‌تان را اجاره بدهید",
  description: `لباس مجلسی‌ای که در کمد مانده را ثبت کنید و از هر اجاره ${n(100 - policy.commissionPercent)}٪ اجاره را بگیرید؛ با ودیعه، عکس تحویل و جدول ثابت خسارت.`,
  path: "/lend",
});

export default function Lend() {
  return (
    <div className="page">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">برای صاحبان لباس</p>
          <h1 className="display">لباسی که یک بار پوشیدید، دوباره به مراسم برود</h1>
          <p className="lead">
            لباس را ثبت کنید و هر درخواست را خودتان تایید یا رد کنید. {n(100 - policy.commissionPercent)}٪ اجاره به شما می‌رسد و ودیعه از لباستان محافظت می‌کند.
          </p>
          <div className="row">
            <Link className="button" href="/garments/new">ثبت لباس</Link>
            <Link className="button quiet" href="/how-it-works#owner">مراحل اجاره دادن</Link>
          </div>
        </div>
        <section className="stack" aria-labelledby="calc">
          <h2 id="calc">لباستان چقدر درآمد دارد؟</h2>
          <EarningsCalculator policy={policy} />
        </section>
      </section>
      <section className="section" aria-labelledby="safe">
        <h2 id="safe">چرا لباستان امن است</h2>
        <ul className="steps">
          <li><h3>ودیعه‌ی {n(policy.depositPercent)}٪ ارزش لباس</h3><p className="muted small">خسارت از همین ودیعه برداشته می‌شود و لازم نیست دنبال کسی بروید.</p></li>
          <li><h3>عکس و کد موقع تحویل</h3><p className="muted small">عکس‌های تحویل مبنای مقایسه‌اند و کد نشان می‌دهد لباس واقعاً دست اجاره‌کننده رسیده.</p></li>
          <li><h3>جدول ثابت خسارت</h3><p className="muted small">مبلغ لکه، پارگی یا گم شدن از قبل معلوم است؛ اختلاف را پشتیبانی بررسی می‌کند.</p></li>
        </ul>
      </section>
      <section className="cta-band">
        <div className="stack-small">
          <h2>ثبت لباس چند دقیقه طول می‌کشد</h2>
          <p>۲ تا ۶ عکس، سایز، ارزش و اجاره. ثبت کردن به معنی قرض دادن نیست.</p>
        </div>
        <Link className="button light" href="/garments/new">ثبت لباس</Link>
      </section>
    </div>
  );
}
