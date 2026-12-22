import { toPersianDigits, toman } from "../lib/format.ts";
import { damageAmount } from "../lib/money.ts";
import type { Action, Role, Status } from "../lib/rentals.ts";
import type { Policy } from "./policy.ts";

/** Wording that depends on status or policy, so a policy change rewrites the pages. */
export const statusText: Record<Status, { label: string; tone: "wait" | "go" | "bad" | "done"; event: string }> = {
  requested: { label: "منتظر جواب صاحب لباس", tone: "wait", event: "درخواست ثبت شد" },
  approved: { label: "تایید شد، منتظر پرداخت", tone: "wait", event: "درخواست تایید شد" },
  paid: { label: "پرداخت شد، منتظر تحویل", tone: "go", event: "اجاره و ودیعه پرداخت شد" },
  handed_over: { label: "دست اجاره‌کننده", tone: "go", event: "لباس تحویل داده شد" },
  returned: { label: "برگشت، منتظر بررسی", tone: "wait", event: "بازگشت لباس ثبت شد" },
  damage_reported: { label: "خسارت اعلام شد", tone: "bad", event: "خسارت اعلام شد" },
  disputed: { label: "در حال بررسی پشتیبانی", tone: "bad", event: "برای پشتیبانی فرستاده شد" },
  settled: { label: "تسویه شد", tone: "done", event: "تسویه شد" },
  rejected: { label: "رد شد", tone: "done", event: "درخواست رد شد" },
  expired: { label: "مهلت تمام شد", tone: "done", event: "مهلت تمام شد" },
  cancelled: { label: "لغو شد", tone: "done", event: "اجاره لغو شد" },
};

export const actorText: Record<Role | "system", string> = {
  owner: "صاحب لباس", renter: "اجاره‌کننده", support: "پشتیبانی", system: "خودکار",
};

export const photoText = { handover: "موقع تحویل", receipt: "رسید خشکشویی", damage: "خسارت" };

const n = toPersianDigits;

export function rules(policy: Policy, value: number, deposit: number): { title: string; text: string }[] {
  return [
    {
      title: "ودیعه",
      text: `${n(policy.depositPercent)}٪ ارزش لباس است و بعد از بازگشت سالم کامل برمی‌گردد.`,
    },
    {
      title: "خشکشویی",
      text: policy.cleaningBy === "renter"
        ? "با اجاره‌کننده است. لباس باید خشکشویی‌شده و همراه عکس رسید برگردد."
        : "با صاحب لباس است و اجاره‌کننده لازم نیست لباس را بشوید.",
    },
    {
      title: "دیرکرد",
      text: `هر روز ${n(policy.lateFeePercentPerDay)}٪ مبلغ اجاره از ودیعه کم می‌شود.`,
    },
    {
      title: "خسارت",
      text: `${policy.damageKinds.map((kind) => `${kind.label}: ${toman(Math.min(deposit, damageAmount(value, kind.key, policy)))}`)
        .join("؛ ")}. بیشتر از ودیعه کم نمی‌شود.`,
    },
  ];
}

export function nextStep(status: Status, role: Role, policy: Policy): { title: string; text: string } {
  const other = role === "owner" ? "اجاره‌کننده" : "صاحب لباس";
  const waiting = (text: string) => ({ title: `منتظر ${other}`, text });
  if (role === "support") {
    return status === "disputed"
      ? { title: "تصمیم با شماست", text: "عکس‌های تحویل و خسارت را مقایسه کنید و مبلغی را که از ودیعه کم می‌شود بنویسید." }
      : { title: statusText[status].label, text: "تا وقتی اختلافی نباشد کاری لازم نیست." };
  }
  switch (status) {
    case "requested": return role === "owner"
      ? { title: "این درخواست را جواب بدهید", text: "اگر تایید کنید، درخواست‌های دیگر همین روزها خودکار رد می‌شوند." }
      : waiting("هنوز پولی پرداخت نمی‌کنید.");
    case "approved": return role === "renter"
      ? { title: "اجاره و ودیعه را پرداخت کنید", text: "پرداخت در این نسخه آزمایشی است و پولی جابه‌جا نمی‌شود." }
      : waiting("بعد از پرداخت، می‌توانید لباس را تحویل بدهید.");
    case "paid": return role === "owner"
      ? { title: "لباس را تحویل بدهید", text: "موقع تحویل، کد چهاررقمی را از اجاره‌کننده بگیرید و از لباس عکس بیندازید." }
      : { title: "موقع گرفتن لباس، این کد را بدهید", text: "کد را فقط وقتی بدهید که لباس را دیده‌اید و سالم است." };
    case "handed_over": return role === "renter"
      ? {
        title: "بعد از پس دادن لباس، بازگشت را ثبت کنید",
        text: policy.cleaningBy === "renter" ? "لباس را خشکشویی کنید و عکس رسید را این‌جا بگذارید." : "لباس را به صاحبش برگردانید.",
      }
      : waiting("وقتی لباس برگشت، آن را بررسی می‌کنید.");
    case "returned": return role === "owner"
      ? { title: "لباس را بررسی کنید", text: "اگر تا پایان مهلت چیزی نگویید، لباس سالم حساب می‌شود." }
      : waiting("اگر لباس سالم باشد، ودیعه کامل برمی‌گردد.");
    case "damage_reported": return role === "renter"
      ? { title: "خسارت را قبول دارید؟", text: "اگر اعتراض کنید، پشتیبانی عکس‌ها را مقایسه می‌کند. اگر تا پایان مهلت چیزی نگویید، مبلغ قبول‌شده حساب می‌شود." }
      : waiting("می‌تواند مبلغ را قبول کند یا اعتراض کند.");
    case "disputed": return { title: "پشتیبانی در حال بررسی است", text: "عکس‌ها و توضیح هر دو طرف بررسی و نتیجه همین‌جا نوشته می‌شود." };
    case "settled": return { title: "این اجاره تمام شد", text: "سهم هر طرف در جدول مبلغ‌ها آمده است." };
    default: return { title: statusText[status].label, text: "پولی از کسی کم نشد." };
  }
}

export const actionText: Partial<Record<Action, string>> = {
  approve: "تایید درخواست", reject: "رد درخواست", cancel: "لغو", pay: "پرداخت آزمایشی",
  confirmSound: "لباس سالم است", notReceived: "لباس به دستم نرسیده", acceptDamage: "مبلغ را قبول دارم",
  closeLost: "بستن به‌عنوان گم‌شده",
};
