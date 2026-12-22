"use client";

import Link from "next/link";
import { useEffect } from "react";
import { supportPhone } from "@/config/brand";
import { toPersianDigits } from "@/lib/format";

/** The body of every error.tsx. `retry` re-fetches and re-renders the broken segment. */
export function ErrorView({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : "";
  return (
    <div className="narrow stack-large page-top" role="alert">
      <p className="eyebrow">مشکلی پیش آمد</p>
      <h1>این صفحه الان باز نشد</h1>
      <p className="lead">
        اطلاعات شما سر جایش است. دوباره امتحان کنید؛ اگر باز هم نشد، با پشتیبانی تماس بگیرید:
        {" "}<a href={`tel:${supportPhone}`} dir="ltr">{toPersianDigits(supportPhone)}</a>
      </p>
      <div className="row">
        <button className="button" type="button" onClick={() => retry()}>دوباره امتحان کنید</button>
        <Link className="button quiet" href="/">برگشت به لباس‌ها</Link>
      </div>
      {digest && <p className="small muted">کد پیگیری: <span dir="ltr">{digest}</span></p>}
    </div>
  );
}
