import Link from "next/link";
import { statusText } from "@/config/text";
import { dayLabel } from "@/lib/dates";
import { toman, toPersianDigits } from "@/lib/format";
import { quote } from "@/lib/money";
import { policy } from "@/config/policy";
import type { Status } from "@/lib/rentals";
import type { Garment, RentalView } from "@/lib/store";

export function StatusBadge({ status }: { status: Status }) {
  const { label, tone } = statusText[status];
  return <span className={`badge ${tone}`}>{label}</span>;
}

export type AmountRow = { label: string; amount: number; total?: boolean };

export function Amounts({ rows }: { rows: AmountRow[] }) {
  return (
    <table className="amounts">
      <tbody>
        {rows.map((row) => (
          <tr key={row.label} className={row.total ? "total" : undefined}>
            <th scope="row">{row.label}</th>
            <td>{toman(row.amount)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function GarmentCard({ garment }: { garment: Garment }) {
  return (
    <Link className="garment" href={`/garments/${garment.id}`}>
      <img src={`/photos/${garment.photos[0]}`} alt={garment.title} loading="lazy" />
      <div className="stack-small">
        <h3>{garment.title}</h3>
        <div className="garment-meta">
          <p className="price">{toman(garment.rent)}</p>
          <span className="tag">سایز {toPersianDigits(garment.size)}</span>
        </div>
        <p className="small muted">ودیعه‌ی برگشتی {toman(quote(garment.value, garment.rent, policy).deposit)}</p>
      </div>
    </Link>
  );
}

/** The policy rules as a definition list, shared by the dress page and the rules page. */
export function Rules({ items }: { items: { title: string; text: string }[] }) {
  return (
    <dl className="rules">
      {items.map((rule) => <div key={rule.title}><dt className="label">{rule.title}</dt><dd>{rule.text}</dd></div>)}
    </dl>
  );
}

export function RentalCard({ rental, person }: { rental: RentalView; person: string }) {
  return (
    <Link className="rental" href={`/rentals/${rental.id}`}>
      <img src={`/photos/${rental.photo}`} alt="" />
      <div>
        <h2>{rental.title}</h2>
        <p className="small muted">{dayLabel(rental.start_date)} تا {dayLabel(rental.end_date)}، {person}</p>
        <StatusBadge status={rental.status} />
      </div>
    </Link>
  );
}
