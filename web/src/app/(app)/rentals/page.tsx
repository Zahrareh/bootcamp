import type { Metadata } from "next";
import Link from "next/link";
import { GarmentCard, RentalCard } from "@/components/ui";
import { requireUser } from "@/lib/session";
import { listGarments, listRentals } from "@/lib/store";

export const metadata: Metadata = { title: "اجاره‌های من" };

export default async function Rentals({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const as = (await searchParams).tab === "renter" ? "renter" : "owner";
  const user = await requireUser(`/rentals?tab=${as}`);
  const now = Date.now();
  const rentals = listRentals(user, as, now);
  const garments = as === "owner" ? listGarments({ ownerId: user.id }, now) : [];
  return (
    <div className="stack-large">
      <h1>اجاره‌های من</h1>
      <nav className="tabs" aria-label="نقش">
        <Link href="/rentals?tab=owner" aria-current={as === "owner" ? "page" : undefined}>لباس‌های من</Link>
        <Link href="/rentals?tab=renter" aria-current={as === "renter" ? "page" : undefined}>لباس‌هایی که گرفته‌ام</Link>
      </nav>
      {rentals.length > 0 ? (
        <div>
          {rentals.map((rental) => (
            <RentalCard key={rental.id} rental={rental}
              person={as === "owner" ? `برای ${rental.renter_name}` : `از ${rental.owner_name}`} />
          ))}
        </div>
      ) : (
        <p className="panel">
          {as === "owner" ? "هنوز درخواستی برای لباس‌هایتان نیامده است." : <>هنوز لباسی نگرفته‌اید. <Link href="/">دیدن لباس‌ها</Link></>}
        </p>
      )}
      {garments.length > 0 && (
        <section className="stack">
          <h2>لباس‌های ثبت‌شده</h2>
          <div className="garments">{garments.map((garment) => <GarmentCard key={garment.id} garment={garment} />)}</div>
        </section>
      )}
    </div>
  );
}
