"use client";

import { useEffect, useId, useState } from "react";
import { toPersianDigits } from "@/lib/format";
import { FieldError, useInvalid } from "./form";

export function PhotoInput({ label, hint }: { label: string; hint: string }) {
  const id = useId();
  const [previews, setPreviews] = useState<string[]>([]);
  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews]);
  return (
    <div className="field photo-field">
      <span className="label" id={`${id}-label`}>{label}</span>
      <input id={id} className="file-input" type="file" aria-labelledby={`${id}-label`} name="photos" multiple accept="image/jpeg,image/png,image/webp"
        aria-invalid={useInvalid("photos")} aria-describedby={`${id}-hint ${id}-error`}
        onChange={(event) => setPreviews([...(event.target.files ?? [])].map((file) => URL.createObjectURL(file)))} />
      <label className="button quiet" htmlFor={id}>{previews.length ? `${toPersianDigits(previews.length)} عکس انتخاب شد. تغییر` : "انتخاب عکس"}</label>
      <p className="small muted" id={`${id}-hint`}>{hint}</p>
      <FieldError name="photos" id={`${id}-error`} />
      {previews.length > 0 && (
        <div className="thumbs">{previews.map((url) => <img key={url} src={url} alt="عکس انتخاب‌شده" />)}</div>
      )}
    </div>
  );
}
