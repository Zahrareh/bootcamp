import Link from "next/link";
import type { ReactNode } from "react";

/** A short message with a way out: used for empty lists, missing pages and errors. */
export function Notice({ title, children, actions, tone = "" }: {
  title: string; children?: ReactNode; actions?: ReactNode; tone?: "" | "bad";
}) {
  return (
    <div className={`notice ${tone}`}>
      <h2>{title}</h2>
      {children && <div className="muted">{children}</div>}
      {actions && <div className="row">{actions}</div>}
    </div>
  );
}

export function NotFoundView() {
  return (
    <div className="narrow stack-large page-top">
      <p className="eyebrow">خطای ۴۰۴</p>
      <h1>این صفحه پیدا نشد</h1>
      <p className="lead">شاید لباس حذف شده باشد، نشانی اشتباه باشد یا اجازه‌ی دیدنش را نداشته باشید.</p>
      <div className="row">
        <Link className="button" href="/">دیدن لباس‌ها</Link>
        <Link className="button quiet" href="/faq">سوال‌های رایج</Link>
      </div>
    </div>
  );
}

/** Grey blocks in the shape of the coming page, so the layout does not jump. */
export function Skeleton({ kind }: { kind: "grid" | "detail" | "list" | "page" }) {
  return (
    <div className="skeleton" aria-busy="true" aria-live="polite">
      <span className="visually-hidden">در حال بارگذاری…</span>
      {kind === "grid" && (
        <div className="garments">{Array.from({ length: 8 }, (_, i) => <div key={i} className="bone card-bone" />)}</div>
      )}
      {kind === "detail" && (
        <div className="split">
          <div className="bone photo-bone" />
          <div className="stack"><div className="bone line-bone wide" /><div className="bone line-bone" /><div className="bone block-bone" /></div>
        </div>
      )}
      {kind === "page" && (
        <div className="stack narrow"><div className="bone line-bone wide" /><div className="bone line-bone" /><div className="bone block-bone" /></div>
      )}
      {kind === "list" && (
        <div className="stack"><div className="bone line-bone wide" />{Array.from({ length: 4 }, (_, i) => <div key={i} className="bone row-bone" />)}</div>
      )}
    </div>
  );
}
