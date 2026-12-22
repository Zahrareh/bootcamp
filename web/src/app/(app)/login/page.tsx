import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/login-form";
import { privatePage } from "@/lib/seo";
import { safePath } from "@/lib/session";

export const metadata: Metadata = { title: "ورود", ...privatePage };

/** Says why the visitor is here, based on where they were going. */
function reason(next: string): string {
  if (next.startsWith("/garments/new")) return "برای ثبت لباس وارد شوید. بعد از ورود مستقیم به فرم ثبت می‌روید.";
  if (/^\/garments\/[^/]+\?/.test(next)) return "برای فرستادن درخواست وارد شوید. روزهایی که انتخاب کرده‌اید سر جایش می‌ماند.";
  if (next.startsWith("/rentals")) return "برای دیدن اجاره‌هایتان وارد شوید.";
  return "با شماره موبایل وارد شوید؛ اگر بار اول است، حساب‌تان همین‌جا ساخته می‌شود.";
}

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safePath((await searchParams).next);
  return (
    <div className="stack-large narrow page-top">
      <div className="stack-small">
        <h1>ورود</h1>
        <p className="lead">{reason(next)}</p>
      </div>
      <div className="panel">
        <LoginForm next={next} />
      </div>
      <p className="small muted">
        ورود فقط با کد یک‌بارمصرف است و رمزی لازم نیست. <Link href="/how-it-works">اجاره چطور کار می‌کند؟</Link>
      </p>
    </div>
  );
}
