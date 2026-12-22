"use client";

import { useState } from "react";
import { addGarment, editGarment } from "@/app/actions";
import type { Policy } from "@/config/policy";
import { parseAmount, toman, toPersianDigits } from "@/lib/format";
import { quote } from "@/lib/money";
import type { Garment } from "@/lib/store";
import { Calendar } from "./calendar";
import { Field, Form, Submit } from "./form";
import { PhotoInput } from "./photo-input";

const SIZES = Array.from({ length: 12 }, (_, i) => 34 + i * 2).map((size) => ({ value: size, label: toPersianDigits(size) }));

export function GarmentForm({ policy, today, horizon, garment, formKey }: {
  policy: Policy; today: string; horizon: number; garment?: Garment; formKey: string;
}) {
  const [value, setValue] = useState(String(garment?.value ?? ""));
  const [rent, setRent] = useState(String(garment?.rent ?? ""));
  const [blocked, setBlocked] = useState(garment?.blocked ?? []);
  const amounts = { value: parseAmount(value), rent: parseAmount(rent) };
  const price = amounts.value && amounts.rent ? quote(amounts.value, amounts.rent, policy) : null;
  return (
    <Form action={garment ? editGarment : addGarment} className="stack-large">
      <input type="hidden" name="id" value={garment?.id ?? ""} />
      <input type="hidden" name="formKey" value={formKey} />
      <input type="hidden" name="blocked" value={blocked.join(",")} />
      {!garment && <PhotoInput label="عکس‌های لباس" hint="۲ تا ۶ عکس، هر کدام تا ۵ مگابایت. بهتر است چهره‌ی کسی در عکس نباشد." />}
      <Field name="title" label="عنوان" defaultValue={garment?.title} placeholder="مثلاً پیراهن شب ساتن زمردی" />
      <Field name="size" label="سایز" options={SIZES} placeholder="انتخاب کنید" defaultValue={garment?.size} />
      <div className="two">
        <Field name="value" label="ارزش لباس (تومان)" numeric defaultValue={garment?.value} onChange={setValue}
          hint={amounts.value ? toman(amounts.value) : "قیمتی که امروز می‌شود آن را فروخت."} />
        <Field name="rent" label="اجاره برای یک مراسم (تومان)" numeric defaultValue={garment?.rent} onChange={setRent}
          hint={amounts.rent ? toman(amounts.rent) : `حداقل ${toman(policy.minRent)}`} />
      </div>
      <div className="panel" aria-live="polite">
        {price ? (
          <p>
            از هر اجاره <strong>{toman(price.rent - price.commission)}</strong> به شما می‌رسد
            {" "}و <strong>{toman(price.deposit)}</strong> ودیعه می‌گیریم.
          </p>
        ) : <p className="muted">ارزش و اجاره را بنویسید تا ودیعه و سهم شما حساب شود.</p>}
      </div>
      <Field name="flaws" label="ایرادهای فعلی لباس (اختیاری)" multiline defaultValue={garment?.flaws}
        hint="اجاره‌کننده این را قبل از درخواست می‌بیند و جلوی اختلاف را می‌گیرد." />
      <fieldset className="stack">
        <legend className="label">روزهایی که لباس را لازم دارید (اختیاری)</legend>
        <Calendar from={today} days={horizon} blocked={[]} selected={blocked}
          onPick={(day) => setBlocked(blocked.includes(day) ? blocked.filter((item) => item !== day) : [...blocked, day])} />
      </fieldset>
      <div><Submit>{garment ? "ذخیره‌ی تغییرها" : "ثبت لباس"}</Submit></div>
    </Form>
  );
}
