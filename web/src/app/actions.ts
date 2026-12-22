"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { demoMode } from "@/config/brand";
import { policy } from "@/config/policy";
import { checkCode, closeSession, createCode, findUser, openSession, saveUser, SESSION_DAYS } from "@/lib/accounts";
import { isDay } from "@/lib/dates";
import { parseAmount, toLatinDigits, toman } from "@/lib/format";
import { deletePhotos, savePhotos } from "@/lib/photos";
import { RuleError, type Action } from "@/lib/rentals";
import { currentUser, requireUser, safePath, SESSION_COOKIE } from "@/lib/session";
import { act, createGarment, removeGarment, requestRental, updateGarment, type GarmentFields } from "@/lib/store";

export type FormState = { error?: string; field?: string; code?: string; needsName?: boolean };

/** Turns a refused rule into a message. Anything unexpected still fails loudly. */
async function guard(work: () => Promise<FormState | void>): Promise<FormState> {
  try {
    return (await work()) ?? {};
  } catch (error) {
    if (error instanceof RuleError) return { error: error.message, field: error.field };
    throw error;
  }
}

const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();
const files = (form: FormData) =>
  form.getAll("photos").filter((item): item is File => item instanceof File && item.size > 0);

// Login

function readPhone(form: FormData): string {
  const phone = toLatinDigits(text(form, "phone"));
  if (!/^09\d{9}$/.test(phone)) throw new RuleError("شماره موبایل را مثل ۰۹۱۲۳۴۵۶۷۸۹ بنویسید.", "phone");
  return phone;
}

export async function sendCode(form: FormData): Promise<FormState> {
  return guard(async () => {
    const phone = readPhone(form);
    if (!demoMode) throw new RuleError("ارسال پیامک هنوز وصل نشده است.");
    return { code: createCode(phone, Date.now()), needsName: !findUser(phone) };
  });
}

export async function login(form: FormData): Promise<FormState> {
  return guard(async () => {
    const phone = readPhone(form);
    const now = Date.now();
    checkCode(phone, toLatinDigits(text(form, "code")), now);
    let user = findUser(phone);
    if (!user) {
      const name = text(form, "name");
      if (name.length < 2 || name.length > 40) throw new RuleError("نامتان را بنویسید.", "name");
      user = saveUser(phone, name);
    }
    (await cookies()).set(SESSION_COOKIE, openSession(phone, user.id, now), {
      httpOnly: true, sameSite: "lax", path: "/", maxAge: SESSION_DAYS * 86_400,
      secure: process.env.COOKIE_SECURE === "true",
    });
    redirect(safePath(text(form, "next")));
  });
}

export async function logout(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) closeSession(token);
  jar.delete(SESSION_COOKIE);
  redirect("/");
}

// Garments

function readGarment(form: FormData): GarmentFields {
  const title = text(form, "title");
  if (title.length < 3 || title.length > 60) throw new RuleError("عنوان باید بین ۳ تا ۶۰ حرف باشد.", "title");
  const size = Number(text(form, "size"));
  if (!Number.isInteger(size) || size < 34 || size > 56 || size % 2) throw new RuleError("سایز را انتخاب کنید.", "size");
  const rent = parseAmount(text(form, "rent"));
  const value = parseAmount(text(form, "value"));
  if (value === null) throw new RuleError("ارزش لباس را به تومان بنویسید.", "value");
  if (rent === null || rent < policy.minRent) throw new RuleError(`اجاره باید حداقل ${toman(policy.minRent)} باشد.`, "rent");
  if (value <= rent) throw new RuleError("ارزش لباس باید از اجاره بیشتر باشد.", "value");
  const flaws = text(form, "flaws");
  if (flaws.length > 500) throw new RuleError("توضیح باید کمتر از ۵۰۰ حرف باشد.", "flaws");
  const blocked = text(form, "blocked").split(",").filter(isDay).slice(0, 120);
  return { title, size, value, rent, flaws, blocked };
}

export async function addGarment(form: FormData): Promise<FormState> {
  return guard(async () => {
    const user = await requireUser("/garments/new");
    const photoFiles = files(form);
    const fields = readGarment(form);
    if (photoFiles.length < 2 || photoFiles.length > 6) throw new RuleError("بین ۲ تا ۶ عکس بگذارید.", "photos");
    const photos = await savePhotos(photoFiles);
    const id = createGarment(user.id, text(form, "formKey"), fields, photos, Date.now());
    redirect(`/garments/${id}`);
  });
}

export async function editGarment(form: FormData): Promise<FormState> {
  return guard(async () => {
    const id = text(form, "id");
    const user = await requireUser(`/garments/${id}/edit`);
    updateGarment(id, user.id, readGarment(form));
    redirect(`/garments/${id}`);
  });
}

export async function deleteGarment(form: FormData): Promise<FormState> {
  return guard(async () => {
    const user = await requireUser("/rentals");
    removeGarment(text(form, "id"), user.id, Date.now());
    redirect("/rentals?tab=owner");
  });
}

// Rentals

export async function requestGarment(form: FormData): Promise<FormState> {
  return guard(async () => {
    const garmentId = text(form, "garmentId");
    const dates = new URLSearchParams({ start: text(form, "start"), end: text(form, "end") });
    // Logging in comes back to the same dress with the same days picked.
    const user = await requireUser(`/garments/${encodeURIComponent(garmentId)}?${dates}`);
    const id = requestRental(garmentId, user.id, text(form, "start"), text(form, "end"), Date.now());
    redirect(`/rentals/${id}`);
  });
}

const ACTIONS: Action[] = ["approve", "reject", "cancel", "pay", "handOver", "giveBack", "confirmSound",
  "reportDamage", "notReceived", "acceptDamage", "object", "resolve", "closeLost"];

export async function moveRental(form: FormData): Promise<FormState> {
  return guard(async () => {
    const id = text(form, "id");
    const action = ACTIONS.find((item) => item === text(form, "action"));
    const user = await currentUser();
    if (!action || !user) throw new RuleError("دوباره وارد شوید.");
    const photoFiles = files(form);
    if (photoFiles.length > 6) throw new RuleError("حداکثر ۶ عکس بگذارید.", "photos");
    const photos = await savePhotos(photoFiles);
    try {
      act(id, user, action, {
        code: toLatinDigits(text(form, "code")),
        damageKind: text(form, "damageKind"),
        note: text(form, "note"),
        amount: parseAmount(text(form, "amount")),
      }, photos, Date.now());
    } catch (error) {
      await deletePhotos(photos);
      throw error;
    }
    redirect(`/rentals/${id}`);
  });
}
