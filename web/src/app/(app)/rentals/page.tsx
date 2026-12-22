import type { Metadata } from "next";
import Link from "next/link";
import { Notice } from "@/components/states";
import { GarmentCard, RentalCard } from "@/components/ui";
import { privatePage } from "@/lib/seo";
import { requireUser } from "@/lib/session";
import { listGarments, listRentals } from "@/lib/store";

export const metadata: Metadata = { title: "اجاره‌های من", ...privatePage };

export default async function Rentals({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  const user = await requireUser(tab ? `/rentals?tab=${tab === "renter" ? "renter" : "owner"}` : "/rentals");
  const now = Date.now();
  const garments = listGarments({ ownerId: user.id }, now);
  // Without a tab, open the side this person actually uses: renters rarely own a listed dress.
  const as = tab === "renter" || tab === "owner" ? tab
    : garments.length > 0 || listRentals(user, "renter", now).length === 0 ? "owner" : "renter";
  const rentals = listRentals(user, as, now);
  return (
    <div className="stack-large">
      <div className="section-head">
        <h1>اجاره‌های من</h1>
        <Link className="button quiet" href="/garments/new">ثبت لباس تازه</Link>
      </div>
      <nav className="tabs" aria-label="نقش">
        <Link href="/rentals?tab=owner" aria-current={as === "owner" ? "page" : undefined}>لباس‌هایی که اجاره داده‌ام</Link>
        <Link href="/rentals?tab=renter" aria-current={as === "renter" ? "page" : undefined}>لباس‌هایی که اجاره کرده‌ام</Link>
      </nav>
      {rentals.length > 0 ? (
        <div className="rentals">
          {rentals.map((rental) => (
            <RentalCard key={rental.id} rental={rental}
              person={as === "owner" ? `برای ${rental.renter_name}` : `از ${rental.owner_name}`} />
          ))}
        </div>
      ) : as === "owner" ? (
        <Notice title={garments.length ? "هنوز درخواستی برای لباس‌هایتان نیامده است" : "هنوز لباسی ثبت نکرده‌اید"}
          actions={garments.length ? null : <Link className="button" href="/garments/new">ثبت اولین لباس</Link>}>
          {garments.length
            ? "وقتی کسی درخواست بدهد، همین‌جا می‌بینید و تا جواب ندهید پولی جابه‌جا نمی‌شود."
            : "لباس مجلسی‌ای که در کمد مانده را ثبت کنید؛ هر درخواست را خودتان تایید یا رد می‌کنید."}
        </Notice>
      ) : (
        <Notice title="هنوز لباسی اجاره نکرده‌اید" actions={<Link className="button" href="/">دیدن لباس‌ها</Link>}>
          لباس و روز مراسم را انتخاب کنید و درخواست بفرستید.
        </Notice>
      )}
      {as === "owner" && garments.length > 0 && (
        <section className="section">
          <h2>لباس‌های ثبت‌شده‌ی من</h2>
          <div className="garments">{garments.map((garment) => <GarmentCard key={garment.id} garment={garment} />)}</div>
        </section>
      )}
    </div>
  );
}
