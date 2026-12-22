import type { Metadata } from "next";
import Link from "next/link";
import { policy } from "@/config/policy";
import { toPersianDigits as n } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "اجاره‌ی لباس مجلسی چطور کار می‌کند",
  description: "از انتخاب لباس تا برگشتن ودیعه، قدم‌به‌قدم؛ هم برای اجاره‌کننده و هم برای صاحب لباس.",
  path: "/how-it-works",
});

const renterSteps = [
  { title: "لباس و روز را انتخاب کنید", text: "با فیلتر سایز و روز مراسم فقط لباس‌های آزاد را می‌بینید. روز گرفتن و پس دادن را در تقویم بزنید." },
  { title: "درخواست بفرستید", text: `هنوز پولی نمی‌دهید. صاحب لباس ${n(policy.approvalHours)} ساعت برای جواب دادن وقت دارد.` },
  { title: "پرداخت کنید", text: `بعد از تایید، ${n(policy.paymentHours)} ساعت برای پرداخت اجاره و ودیعه فرصت دارید.` },
  { title: "لباس را بگیرید", text: "موقع تحویل یک کد چهاررقمی به صاحب لباس می‌دهید. فقط وقتی کد را بدهید که لباس را دیده‌اید و سالم است." },
  {
    title: "پس بدهید و ودیعه را بگیرید",
    text: policy.cleaningBy === "renter"
      ? "لباس را خشکشویی کنید، برگردانید و عکس رسید را بگذارید. اگر لباس سالم باشد ودیعه کامل برمی‌گردد."
      : "لباس را برگردانید. اگر سالم باشد ودیعه کامل برمی‌گردد.",
  },
];

const ownerSteps = [
  { title: "لباس را ثبت کنید", text: "۲ تا ۶ عکس، سایز، ارزش و مبلغ اجاره. ودیعه و سهم شما همان لحظه حساب می‌شود." },
  { title: "درخواست‌ها را جواب بدهید", text: "هر درخواست را خودتان تایید یا رد می‌کنید. با تایید یکی، بقیه‌ی درخواست‌های همان روزها خودکار رد می‌شوند." },
  { title: "تحویل بدهید", text: "از لباس عکس بگیرید و کد چهاررقمی را از اجاره‌کننده بگیرید و ثبت کنید." },
  { title: "بررسی کنید", text: `بعد از بازگشت ${n(policy.inspectionHours)} ساعت وقت دارید لباس را ببینید. اگر آسیب دیده، نوعش را از جدول خسارت انتخاب کنید.` },
  { title: "سهمتان را بگیرید", text: `${n(100 - policy.commissionPercent)}٪ اجاره، به اضافه‌ی مبلغ خسارت اگر بوده، به شما می‌رسد.` },
];

function Steps({ steps }: { steps: { title: string; text: string }[] }) {
  return (
    <ol className="steps">
      {steps.map((step) => <li key={step.title}><h3>{step.title}</h3><p className="muted small">{step.text}</p></li>)}
    </ol>
  );
}

export default function HowItWorks() {
  return (
    <div className="page">
      <header className="page-head narrow">
        <p className="eyebrow">چطور کار می‌کند</p>
        <h1>از انتخاب لباس تا برگشتن ودیعه</h1>
        <p className="lead">
          هم‌کمد صاحب لباس و اجاره‌کننده را به هم می‌رساند و قانون ودیعه، خشکشویی و خسارت را از قبل روشن می‌کند؛ تا لازم نباشد سر هیچ‌چیز چانه بزنید.
        </p>
      </header>
      <section className="section" aria-labelledby="renter">
        <div className="section-head">
          <h2 id="renter">اگر لباس می‌خواهید</h2>
          <Link href="/#garments">دیدن لباس‌ها</Link>
        </div>
        <Steps steps={renterSteps} />
      </section>
      <section className="section" aria-labelledby="owner">
        <div className="section-head">
          <h2 id="owner">اگر لباس دارید</h2>
          <Link href="/lend">حساب درآمد لباس</Link>
        </div>
        <Steps steps={ownerSteps} />
      </section>
      <section className="section narrow" aria-labelledby="trouble">
        <h2 id="trouble">اگر مشکلی پیش بیاید</h2>
        <div className="prose">
          <p>
            اگر صاحب لباس خسارت اعلام کند، مبلغ از جدول ثابت می‌آید و بیشتر از ودیعه نمی‌شود. اجاره‌کننده {n(policy.objectionHours)} ساعت
            فرصت دارد قبول یا اعتراض کند. با اعتراض، پشتیبانی عکس‌های موقع تحویل و عکس‌های خسارت را مقایسه می‌کند و تصمیمش را برای هر دو طرف می‌نویسد.
          </p>
          <p>
            اگر لباس دیر برگردد، هر روز {n(policy.lateFeePercentPerDay)}٪ اجاره از ودیعه کم می‌شود. بعد از {n(policy.lostAfterLateDays)} روز
            تاخیر، لباس می‌تواند گم‌شده حساب شود.
          </p>
        </div>
        <p><Link href="/rules">همه‌ی قانون‌ها و هزینه‌ها</Link> · <Link href="/faq">سوال‌های رایج</Link></p>
      </section>
    </div>
  );
}
