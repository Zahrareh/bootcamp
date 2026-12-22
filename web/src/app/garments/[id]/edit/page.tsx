import { notFound } from "next/navigation";
import { deleteGarment } from "@/app/actions";
import { Form, Submit } from "@/components/form";
import { GarmentForm } from "@/components/garment-form";
import { policy } from "@/config/policy";
import { dayOf } from "@/lib/dates";
import { requireUser } from "@/lib/session";
import { getGarment, HORIZON_DAYS } from "@/lib/store";

export default async function EditGarment({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/garments/${id}/edit`);
  const garment = getGarment(id);
  if (!garment || garment.removed || garment.owner_id !== user.id) notFound();
  return (
    <div className="stack-large narrow">
      <div>
        <h1>ویرایش لباس</h1>
        <p className="muted">مبلغ اجاره‌های باز با این تغییرها عوض نمی‌شود.</p>
      </div>
      <GarmentForm policy={policy} today={dayOf(Date.now())} horizon={HORIZON_DAYS} garment={garment} formKey="" />
      <Form action={deleteGarment}>
        <input type="hidden" name="id" value={garment.id} />
        <div><Submit tone="danger">حذف لباس</Submit></div>
      </Form>
    </div>
  );
}
