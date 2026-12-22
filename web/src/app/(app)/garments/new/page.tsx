import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import { GarmentForm } from "@/components/garment-form";
import { policy } from "@/config/policy";
import { dayOf } from "@/lib/dates";
import { privatePage } from "@/lib/seo";
import { requireUser } from "@/lib/session";
import { HORIZON_DAYS } from "@/lib/store";

export const metadata: Metadata = { title: "ثبت لباس", ...privatePage };

export default async function NewGarment() {
  await requireUser("/garments/new");
  return (
    <div className="stack-large narrow">
      <div className="stack-small">
        <h1>لباستان را ثبت کنید</h1>
        <p className="muted">ثبت لباس به معنی قرض دادنش نیست. هر درخواست را خودتان تایید یا رد می‌کنید.</p>
      </div>
      <GarmentForm policy={policy} today={dayOf(Date.now())} horizon={HORIZON_DAYS} formKey={randomUUID()} />
    </div>
  );
}
