import Link from "next/link";

export default function NotFound() {
  return (
    <div className="stack narrow">
      <h1>این صفحه پیدا نشد</h1>
      <p>شاید حذف شده باشد یا اجازه‌ی دیدنش را نداشته باشید.</p>
      <p><Link href="/">برگشت به لباس‌ها</Link></p>
    </div>
  );
}
