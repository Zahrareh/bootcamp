import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RentalActions } from "@/components/rental-actions";
import { Amounts, Rules, StatusBadge, type AmountRow } from "@/components/ui";
import { actorText, nextStep, photoText, rules, statusText } from "@/config/text";
import { dayLabel, dayOf, timeLabel } from "@/lib/dates";
import { toman, toPersianDigits } from "@/lib/format";
import { lateFee } from "@/lib/money";
import { allowedActions, deadline, lateDays, settlement, type Rental } from "@/lib/rentals";
import { privatePage } from "@/lib/seo";
import { requireUser } from "@/lib/session";
import { getRental } from "@/lib/store";

export const metadata: Metadata = { title: "جزئیات اجاره", ...privatePage };

function amountRows(rental: Rental, late: number): AmountRow[] {
  const rows: AmountRow[] = [
    { label: "اجاره", amount: rental.rent },
    { label: "ودیعه", amount: rental.deposit },
    { label: "پرداخت اجاره‌کننده", amount: rental.rent + rental.deposit, total: true },
  ];
  if (late) rows.push({ label: "دیرکرد", amount: late });
  if (rental.damage_amount) rows.push({ label: "خسارت", amount: rental.damage_amount });
  if (rental.status !== "settled") return rows;
  const parts = settlement(rental);
  return [
    ...rows,
    { label: "کارمزد ما", amount: parts.toPlatform },
    { label: "به صاحب لباس رسید", amount: parts.toOwner, total: true },
    { label: "به اجاره‌کننده برگشت", amount: parts.toRenter, total: true },
  ];
}

export default async function RentalPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/rentals/${id}`);
  const now = Date.now();
  const found = getRental(id, user, now);
  if (!found) notFound();
  const { rental, role, events, photos } = found;
  const today = dayOf(now);
  const actions = allowedActions(rental, role, today);
  const step = nextStep(rental.status, role, rental.policy);
  const due = deadline(rental);
  const overdue = rental.status === "handed_over" ? lateDays(rental, today) : 0;
  const late = overdue ? Math.min(rental.deposit, lateFee(rental.rent, overdue, rental.policy)) : rental.late_fee;
  const kind = rental.policy.damageKinds.find((item) => item.key === rental.damage_kind);
  const showsCode = role === "renter" && rental.status === "paid";
  const mine = actions.some((action) => action !== "cancel") || showsCode;
  const notes = [
    kind && { title: "خسارت اعلام‌شده", text: `${kind.label}. ${rental.damage_note}` },
    !kind && rental.damage_note && { title: "گزارش صاحب لباس", text: rental.damage_note },
    rental.objection && { title: "اعتراض اجاره‌کننده", text: rental.objection },
    rental.resolution && { title: "تصمیم پشتیبانی", text: rental.resolution },
  ].filter((note) => !!note);
  return (
    <div className="stack-large">
      <div className="stack-small">
        <Link className="back-link" href={role === "support" ? "/support" : `/rentals?tab=${role}`}>
          {role === "support" ? "موردهای پشتیبانی" : "اجاره‌های من"}
        </Link>
        <StatusBadge status={rental.status} />
        <h1>{rental.title}</h1>
        <p className="muted">
          {dayLabel(rental.start_date)} تا {dayLabel(rental.end_date)}، {rental.owner_name} به {rental.renter_name}
        </p>
      </div>
      <div className="split">
        <div className="stack-large">
          <section className={`step stack ${mine ? "mine" : ""}`}>
            <div>
              <h2>{step.title}</h2>
              <p>{step.text}</p>
              {due && <p className="small muted">مهلت: {timeLabel(due)}</p>}
            </div>
            {showsCode && <p className="code">{toPersianDigits(rental.handover_code)}</p>}
            {overdue > 0 && (
              <p className="error-box">{toPersianDigits(overdue)} روز از زمان بازگشت گذشته است. دیرکرد تا امروز {toman(late)}.</p>
            )}
            <RentalActions id={rental.id} actions={actions} policy={rental.policy} value={rental.value} deposit={rental.deposit} />
          </section>
          {notes.map((note) => <section key={note.title} className="panel stack-small"><h2>{note.title}</h2><p>{note.text}</p></section>)}
          {photos.length > 0 && (
            <section className="stack">
              <h2>عکس‌ها</h2>
              {(["handover", "receipt", "damage"] as const).map((type) => {
                const group = photos.filter((photo) => photo.kind === type);
                return group.length > 0 && (
                  <figure key={type}>
                    <figcaption className="muted">{photoText[type]}</figcaption>
                    <div className="thumbs">
                      {group.map((photo) => (
                        <a key={photo.name} href={`/photos/${photo.name}`}><img src={`/photos/${photo.name}`} alt={photoText[type]} /></a>
                      ))}
                    </div>
                  </figure>
                );
              })}
            </section>
          )}
        </div>
        <div className="stack-large">
          <section className="panel stack-small"><h2>مبلغ‌ها</h2><Amounts rows={amountRows(rental, late)} /></section>
          <section className="stack">
            <h2>تاریخچه</h2>
            <ol className="timeline">
              {events.map((event) => (
                <li key={`${event.status}-${event.at}`}>
                  <p>{statusText[event.status].event}</p>
                  <p className="small muted">{actorText[event.actor]}، {timeLabel(event.at)}</p>
                </li>
              ))}
            </ol>
          </section>
          <details>
            <summary>قانون‌های این اجاره</summary>
            <Rules items={rules(rental.policy, rental.value, rental.deposit)} />
          </details>
        </div>
      </div>
    </div>
  );
}
