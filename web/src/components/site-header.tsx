import Link from "next/link";
import { logout } from "@/app/actions";
import { brand } from "@/config/brand";
import type { User } from "@/lib/store";
import { NavLink } from "./nav-link";

/**
 * `user` is undefined on static pages, which must not read the session to stay
 * prerendered; null means a visitor who is not logged in.
 */
export function SiteHeader({ user }: { user?: User | null }) {
  return (
    <header className="site-header">
      <div className="container">
        <Link className="brand" href="/">{brand.name}</Link>
        <nav aria-label="اصلی" className="main-nav">
          <NavLink href="/">لباس‌ها</NavLink>
          <NavLink href="/how-it-works">چطور کار می‌کند</NavLink>
          <NavLink href="/blog">مجله</NavLink>
          {user && <NavLink href="/rentals">اجاره‌های من</NavLink>}
          {user?.is_support ? <NavLink href="/support">پشتیبانی</NavLink> : null}
        </nav>
        <div className="header-actions">
          {user
            ? <Link className="button small" href="/garments/new">ثبت لباس</Link>
            : <Link className="button small" href="/lend">لباستان را اجاره بدهید</Link>}
          {user === undefined && <Link className="account" href="/rentals">حساب من</Link>}
          {user === null && <Link className="account" href="/login">ورود</Link>}
          {user && <form action={logout}><button className="account" title={user.name}>خروج</button></form>}
        </div>
      </div>
    </header>
  );
}
