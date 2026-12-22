import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Notice } from "@/components/states";
import { RentalCard } from "@/components/ui";
import { privatePage } from "@/lib/seo";
import { requireUser } from "@/lib/session";
import { listForSupport } from "@/lib/store";

export const metadata: Metadata = { title: "پشتیبانی", ...privatePage };

export default async function Support() {
  const user = await requireUser("/support");
  if (!user.is_support) notFound();
  const rentals = listForSupport(Date.now());
  return (
    <div className="stack-large">
      <h1>موردهایی که تصمیم می‌خواهند</h1>
      {rentals.length > 0
        ? <div className="rentals">{rentals.map((rental) => <RentalCard key={rental.id} rental={rental} person={`${rental.owner_name} و ${rental.renter_name}`} />)}</div>
        : <Notice title="فعلاً اختلافی باز نیست">اعتراض‌ها و لباس‌هایی که خیلی دیر شده‌اند این‌جا می‌آیند.</Notice>}
    </div>
  );
}
