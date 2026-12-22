import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteGarment } from "@/app/actions";
import { Form, Submit } from "@/components/form";
import { GarmentForm } from "@/components/garment-form";
import { policy } from "@/config/policy";
import { dayOf } from "@/lib/dates";
import { privatePage } from "@/lib/seo";
import { requireUser } from "@/lib/session";
import { getGarment, HORIZON_DAYS } from "@/lib/store";

export const metadata: Metadata = { title: "ویرایش لباس", ...privatePage };

export default async function EditGarment({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/garments/${id}/edit`);
  const garment = getGarment(id);
  if (!garment || garment.removed || garment.owner_id !== user.id) notFound();
  return (
    <div className="stack-large narrow">
      <div className="stack-small">
        <Link className="back-link" href={`/garments/${garment.id}`}>{garment.title}</Link>
        <h1>ویرایش لباس</h1>
        <p className="muted">مبلغ اجاره‌های باز با این تغییرها عوض نمی‌شود.</p>
      </div>
      <GarmentForm policy={policy} today={dayOf(Date.now())} horizon={HORIZON_DAYS} garment={garment} formKey="" />
      <details className="panel">
        <summary>حذف این لباس</summary>
        {/* A second, explicit step: deleting cannot be undone. */}
        <Form action={deleteGarment}>
          <input type="hidden" name="id" value={garment.id} />
          <p>لباس از فهرست برداشته می‌شود و درخواست تازه‌ای نمی‌گیرد. این کار برگشت ندارد.</p>
          <div><Submit tone="danger">بله، حذف شود</Submit></div>
        </Form>
      </details>
    </div>
  );
}
