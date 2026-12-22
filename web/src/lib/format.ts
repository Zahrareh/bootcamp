export function toPersianDigits(value: string | number): string {
  return String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
}

export function toLatinDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));
}

/** Reads a whole number typed with any digits and thousands separators. */
export function parseAmount(value: string): number | null {
  const digits = toLatinDigits(value).replace(/[\s,٬،.]/g, "");
  return /^\d{1,12}$/.test(digits) ? Number(digits) : null;
}

export function toman(amount: number): string {
  const grouped = String(amount).replace(/\B(?=(\d{3})+$)/g, "٬");
  return `${toPersianDigits(grouped)} تومان`;
}
