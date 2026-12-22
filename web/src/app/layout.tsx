import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import "vazirmatn/Vazirmatn-Variable-font-face.css";
import "./tokens.css";
import "./globals.css";
import { brand, demoMode } from "@/config/brand";
import { currentUser } from "@/lib/session";
import { logout } from "./actions";

export const metadata: Metadata = { title: { default: brand.name, template: `%s | ${brand.name}` }, description: brand.tagline };
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default async function Layout({ children }: { children: ReactNode }) {
  const user = await currentUser();
  return (
    <html lang="fa" dir="rtl">
      <body>
        <header className="site-header">
          <div className="container">
            <Link className="brand" href="/">{brand.name}</Link>
            <nav aria-label="اصلی">
              <Link href="/garments/new">ثبت لباس</Link>
              {user && <Link href="/rentals">اجاره‌های من</Link>}
              {user?.is_support ? <Link href="/support">پشتیبانی</Link> : null}
            </nav>
            {user
              ? <form action={logout}><button>خروج ({user.name})</button></form>
              : <Link href="/login">ورود</Link>}
          </div>
        </header>
        <main><div className="container">{children}</div></main>
        {demoMode && (
          <footer className="site-footer">
            <div className="container small muted">نسخه‌ی آزمایشی. پرداخت‌ها شبیه‌سازی می‌شوند و پولی جابه‌جا نمی‌شود.</div>
          </footer>
        )}
      </body>
    </html>
  );
}
