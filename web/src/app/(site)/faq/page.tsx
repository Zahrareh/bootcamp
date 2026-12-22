import type { Metadata } from "next";
import Link from "next/link";
import { getFaqs } from "@/lib/content";
import { jsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "سوال‌های رایج",
  description: "ودیعه، خسارت، خشکشویی، دیرکرد و پرداخت در اجاره‌ی لباس مجلسی؛ جواب کوتاه سوال‌هایی که بیشتر پرسیده می‌شوند.",
  path: "/faq",
});

export default async function Faq() {
  const faqs = await getFaqs();
  return (
    <div className="stack-large narrow">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({
        "@context": "https://schema.org", "@type": "FAQPage",
        mainEntity: faqs.map((faq) => ({ "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer } })),
      }) }} />
      <header className="page-head">
        <p className="eyebrow">سوال‌های رایج</p>
        <h1>قبل از اجاره، این‌ها را بدانید</h1>
      </header>
      <div className="faq">
        {faqs.map((faq, index) => (
          <details key={faq.question} open={index === 0}>
            <summary>{faq.question}</summary>
            <div><p>{faq.answer}</p></div>
          </details>
        ))}
      </div>
      <p className="muted">
        جوابتان را پیدا نکردید؟ <Link href="/rules">قانون‌ها و هزینه‌ها</Link> را ببینید یا با پشتیبانی تماس بگیرید؛ شماره پایین صفحه است.
      </p>
    </div>
  );
}
