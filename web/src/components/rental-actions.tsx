"use client";

import type { ReactNode } from "react";
import { moveRental } from "@/app/actions";
import { actionText } from "@/config/text";
import type { Policy } from "@/config/policy";
import { toman } from "@/lib/format";
import { damageAmount } from "@/lib/money";
import type { Action } from "@/lib/rentals";
import { Field, FieldError, Form, Submit } from "./form";
import { PhotoInput } from "./photo-input";

const TONE: Partial<Record<Action, "quiet" | "danger">> = {
  reject: "quiet", cancel: "danger", notReceived: "danger", closeLost: "danger",
};

/** Draws the controls for the actions the server says this person may take. */
export function RentalActions({ id, actions, policy, value, deposit }: {
  id: string; actions: Action[]; policy: Policy; value: number; deposit: number;
}) {
  const form = (action: Action, children: ReactNode, submit: string) => (
    <Form key={action} action={moveRental}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="action" value={action} />
      {children}
      <div><Submit>{submit}</Submit></div>
    </Form>
  );
  const special: Partial<Record<Action, ReactNode>> = {
    handOver: form("handOver", <>
      <Field name="code" label="کد تحویل" numeric />
      <PhotoInput label="عکس لباس موقع تحویل" hint="حداقل ۲ عکس از جلو و پشت. اگر اختلافی شد، با همین‌ها مقایسه می‌شود." />
    </>, "ثبت تحویل"),
    giveBack: form("giveBack", policy.cleaningBy === "renter"
      && <PhotoInput label="عکس رسید خشکشویی" hint="یک عکس خوانا کافی است." />, "لباس را پس دادم"),
    reportDamage: (
      <details key="reportDamage">
        <summary>لباس آسیب دیده است</summary>
        {form("reportDamage", <>
          <fieldset>
            <legend className="label">نوع خسارت</legend>
            {policy.damageKinds.map((kind) => (
              <label className="choice" key={kind.key}>
                <input type="radio" name="damageKind" value={kind.key} />
                <span>{kind.label}، {toman(Math.min(deposit, damageAmount(value, kind.key, policy)))}</span>
              </label>
            ))}
            <FieldError name="damageKind" />
          </fieldset>
          <PhotoInput label="عکس خسارت" hint="حداقل یک عکس نزدیک." />
          <Field name="note" label="توضیح" multiline />
        </>, "اعلام خسارت")}
      </details>
    ),
    object: (
      <details key="object">
        <summary>اعتراض دارم</summary>
        {form("object", <Field name="note" label="چرا قبول ندارید؟" multiline />, "فرستادن برای پشتیبانی")}
      </details>
    ),
    resolve: form("resolve", <>
      <Field name="amount" label="مبلغی که از ودیعه کم می‌شود (تومان)" numeric hint={`از صفر تا ${toman(deposit)}`} />
      <Field name="note" label="دلیل تصمیم" multiline hint="هر دو طرف این را می‌بینند." />
    </>, "ثبت تصمیم و تسویه"),
  };
  const simple = actions.filter((action) => !special[action]);
  return (
    <>
      {simple.length > 0 && (
        <Form action={moveRental} className="row">
          <input type="hidden" name="id" value={id} />
          {simple.map((action) => (
            <Submit key={action} name="action" value={action} tone={TONE[action]}>{actionText[action]}</Submit>
          ))}
        </Form>
      )}
      {actions.map((action) => special[action])}
    </>
  );
}
