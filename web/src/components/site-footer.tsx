import Link from "next/link";
import { brand, demoMode, supportPhone } from "@/config/brand";
import { toPersianDigits } from "@/lib/format";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="stack-small">
            <p className="brand">{brand.name}</p>
            <p className="muted">{brand.tagline}</p>
          </div>
          <nav aria-label="اجاره" className="stack-small">
            <h2 className="label">اجاره</h2>
            <Link href="/">لباس‌های آماده</Link>
            <Link href="/lend">اجاره دادن لباس</Link>
            <Link href="/how-it-works">چطور کار می‌کند</Link>
          </nav>
          <nav aria-label="راهنما" className="stack-small">
            <h2 className="label">راهنما</h2>
            <Link href="/faq">سوال‌های رایج</Link>
            <Link href="/rules">قانون‌ها و هزینه‌ها</Link>
            <Link href="/blog">مجله</Link>
          </nav>
          <div className="stack-small">
            <h2 className="label">پشتیبانی</h2>
            <a href={`tel:${supportPhone}`} dir="ltr" className="phone">{toPersianDigits(supportPhone)}</a>
          </div>
        </div>
        {demoMode && <p className="small muted demo-note">نسخه‌ی آزمایشی. پرداخت‌ها شبیه‌سازی می‌شوند و پولی جابه‌جا نمی‌شود.</p>}
      </div>
    </footer>
  );
}
