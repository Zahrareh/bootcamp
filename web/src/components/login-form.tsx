"use client";

import { useState } from "react";
import { login, sendCode, type FormState } from "@/app/actions";
import { toPersianDigits } from "@/lib/format";
import { Field, Form, Submit } from "./form";

export function LoginForm({ next }: { next: string }) {
  const [phone, setPhone] = useState("");
  const [sent, setSent] = useState<FormState>({});
  if (!sent.code) {
    return (
      <Form action={sendCode} onDone={setSent}>
        <Field name="phone" label="شماره موبایل" numeric placeholder="۰۹۱۲۳۴۵۶۷۸۹" defaultValue={phone} onChange={setPhone} />
        <div><Submit>گرفتن کد</Submit></div>
      </Form>
    );
  }
  return (
    <Form action={login} key="code">
      <input type="hidden" name="phone" value={phone} />
      <input type="hidden" name="next" value={next} />
      <p className="info-box">
        نسخه‌ی آزمایشی است و پیامکی فرستاده نمی‌شود. کد شما: <strong data-testid="code">{toPersianDigits(sent.code)}</strong>
      </p>
      <Field name="code" label="کد ورود" numeric />
      {sent.needsName && <Field name="name" label="نام" hint="طرف مقابل اجاره این نام را می‌بیند." />}
      <div className="row">
        <Submit>ورود</Submit>
        <button type="button" className="button quiet" onClick={() => setSent({})}>تغییر شماره</button>
      </div>
    </Form>
  );
}
