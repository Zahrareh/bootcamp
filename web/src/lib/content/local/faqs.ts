import { policy } from "../../../config/policy.ts";
import { toman, toPersianDigits as n } from "../../format.ts";
import type { Faq } from "../types.ts";

/**
 * The local FAQ reads its numbers from the policy, so they cannot drift from the real rules.
 * A CMS version would have to keep them in step by hand, or keep using these few lines.
 */
export const faqs = (): Faq[] => [
  {
    question: "ودیعه چقدر است و کی برمی‌گردد؟",
    answer: `ودیعه ${n(policy.depositPercent)}٪ ارزش لباس است. اگر لباس سالم برگردد، یا صاحب لباس تا ${n(policy.inspectionHours)} ساعت بعد از بازگشت چیزی نگوید، کامل برمی‌گردد.`,
  },
  {
    question: "اگر لباس آسیب ببیند چه می‌شود؟",
    answer: `مبلغ هر نوع آسیب در جدول ثابت خسارت آمده و بیشتر از ودیعه کم نمی‌شود. اگر مبلغ را قبول ندارید، ${n(policy.objectionHours)} ساعت فرصت اعتراض دارید و پشتیبانی عکس‌های تحویل و خسارت را مقایسه می‌کند.`,
  },
  {
    question: "خشکشویی با کیست؟",
    answer: policy.cleaningBy === "renter"
      ? "با اجاره‌کننده. لباس باید خشکشویی‌شده و همراه عکس رسید برگردد."
      : "با صاحب لباس؛ اجاره‌کننده لازم نیست لباس را بشوید.",
  },
  {
    question: "چند روز می‌شود لباس را نگه داشت؟",
    answer: `حداکثر ${n(policy.maxRentalDays)} روز، از روز گرفتن تا روز پس دادن. اگر دیر برگردانید، هر روز ${n(policy.lateFeePercentPerDay)}٪ اجاره از ودیعه کم می‌شود.`,
  },
  {
    question: "کی پول می‌دهم؟",
    answer: `بعد از این‌که صاحب لباس درخواست را تایید کرد. از آن لحظه ${n(policy.paymentHours)} ساعت برای پرداخت اجاره و ودیعه فرصت دارید. در این نسخه‌ی آزمایشی پرداخت شبیه‌سازی می‌شود.`,
  },
  {
    question: "از هر اجاره چقدر به صاحب لباس می‌رسد؟",
    answer: `${n(100 - policy.commissionPercent)}٪ مبلغ اجاره. کارمزد ما ${n(policy.commissionPercent)}٪ است و حداقل اجاره ${toman(policy.minRent)}.`,
  },
  {
    question: "تحویل و بازگشت لباس چطور انجام می‌شود؟",
    answer: "زمان و جای تحویل را دو طرف خودشان هماهنگ می‌کنند. موقع تحویل، اجاره‌کننده یک کد چهاررقمی به صاحب لباس می‌دهد؛ تا کد ثبت نشود، لباس تحویل‌شده حساب نمی‌شود.",
  },
];
