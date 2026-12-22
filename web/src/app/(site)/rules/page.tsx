import type { Metadata } from "next";
import Link from "next/link";
import { Rules } from "@/components/ui";
import { policy } from "@/config/policy";
import { toman, toPersianDigits as n } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "قانون‌ها و هزینه‌ها",
  description: "ودیعه، کارمزد، خشکشویی، دیرکرد، مهلت‌ها و جدول خسارت اجاره‌ی لباس مجلسی، همه در یک صفحه.",
  path: "/rules",
});

/** Written from config/policy.ts, so a policy change rewrites this page. */
export default function RulesPage() {
  const money = [
    { title: "ودیعه", text: `${n(policy.depositPercent)}٪ ارزش لباس. بعد از بازگشت سالم کامل برمی‌گردد و هیچ کسری بیشتر از آن نمی‌شود.` },
    { title: "کارمزد", text: `${n(policy.commissionPercent)}٪ مبلغ اجاره، از سهم صاحب لباس. اجاره‌کننده کارمزد جداگانه‌ای نمی‌دهد.` },
    { title: "حداقل اجاره", text: toman(policy.minRent) },
    {
      title: "خشکشویی",
      text: policy.cleaningBy === "renter"
        ? "با اجاره‌کننده. لباس خشکشویی‌شده و همراه عکس رسید برمی‌گردد."
        : "با صاحب لباس. اجاره‌کننده لازم نیست لباس را بشوید.",
    },
    { title: "دیرکرد", text: `هر روز ${n(policy.lateFeePercentPerDay)}٪ اجاره از ودیعه. بعد از ${n(policy.lostAfterLateDays)} روز تاخیر لباس می‌تواند گم‌شده حساب شود.` },
  ];
  const time = [
    { title: "مدت اجاره", text: `حداکثر ${n(policy.maxRentalDays)} روز، از روز گرفتن تا روز پس دادن.` },
    { title: "فاصله‌ی بین دو اجاره", text: `${n(policy.bufferDays)} روز، برای خشکشویی و بررسی.` },
    { title: "جواب صاحب لباس", text: `${n(policy.approvalHours)} ساعت؛ بعد از آن درخواست خودکار منقضی می‌شود.` },
    { title: "پرداخت", text: `${n(policy.paymentHours)} ساعت بعد از تایید.` },
    { title: "بررسی بعد از بازگشت", text: `${n(policy.inspectionHours)} ساعت. اگر صاحب لباس چیزی نگوید، لباس سالم حساب می‌شود.` },
    { title: "اعتراض به خسارت", text: `${n(policy.objectionHours)} ساعت. بعد از آن مبلغ اعلام‌شده قبول‌شده حساب می‌شود.` },
  ];
  return (
    <div className="stack-large narrow">
      <header className="page-head">
        <p className="eyebrow">قانون‌ها و هزینه‌ها</p>
        <h1>همه‌ی عددها، قبل از اجاره</h1>
        <p className="lead">
          این قانون‌ها برای همه‌ی لباس‌ها یکی است. هر اجاره قانون‌های روز درخواستش را نگه می‌دارد؛ تغییر بعدی روی اجاره‌های باز اثر ندارد.
        </p>
      </header>
      <section className="panel stack-small" aria-labelledby="money"><h2 id="money">پول</h2><Rules items={money} /></section>
      <section className="panel stack-small" aria-labelledby="time"><h2 id="time">مهلت‌ها</h2><Rules items={time} /></section>
      <section className="panel stack-small" aria-labelledby="damage">
        <h2 id="damage">جدول خسارت</h2>
        <table className="amounts">
          <tbody>
            {policy.damageKinds.map((kind) => (
              <tr key={kind.key}><th scope="row">{kind.label}</th><td>{n(kind.percentOfValue)}٪ ارزش لباس</td></tr>
            ))}
          </tbody>
        </table>
        <p className="small muted">مبلغ هر مورد هیچ‌وقت از ودیعه بیشتر نمی‌شود. مبلغ دقیق را در صفحه‌ی هر لباس می‌بینید.</p>
      </section>
      <p className="muted"><Link href="/faq">سوال‌های رایج</Link> · <Link href="/how-it-works">چطور کار می‌کند</Link></p>
    </div>
  );
}
