/**
 * Walks the main path and a disputed damage claim in a real browser.
 * Needs Playwright and a running, seeded app: npm run e2e
 */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { join } from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const SHOTS = process.env.SHOTS;
const photo = (name) => join(import.meta.dirname, `../seed/${name}.jpg`);
const latin = (text) => text.replace(/[۰-۹]/g, (digit) => digit.charCodeAt(0) - 0x06f0);

const browser = await chromium.launch();
const problems = [];

async function enter(phone, viewport) {
  const page = await (await browser.newContext({ viewport, deviceScaleFactor: SHOTS ? 2 : 1, locale: "fa-IR" })).newPage();
  page.setDefaultTimeout(10_000);
  page.on("pageerror", (error) => problems.push(String(error)));
  page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
  await page.goto(`${BASE}/login`);
  await page.getByLabel("شماره موبایل").fill(phone);
  await page.getByRole("button", { name: "گرفتن کد" }).click();
  await page.getByLabel("کد ورود").fill(latin(await page.getByTestId("code").innerText()));
  await page.getByRole("button", { name: "ورود", exact: true }).click();
  await page.waitForURL(`${BASE}/`);
  return page;
}

async function check(page, name) {
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(extra <= 0, `${name} scrolls sideways by ${extra}px`);
  if (SHOTS) await page.screenshot({ path: join(SHOTS, `${name}.png`), fullPage: true });
}

const press = (page, name) => page.getByRole("button", { name, exact: true }).click();

async function rent(owner, renter, garmentUrl, from) {
  await renter.goto(garmentUrl);
  await press(renter, "بعدی");
  const days = renter.locator(".calendar button:enabled");
  await days.nth(from).click();
  await days.nth(from + 1).click();
  await check(renter, "garment");
  await press(renter, "درخواست اجاره");
  await renter.waitForURL(/\/rentals\//);
  const url = renter.url();
  await owner.goto(url);
  await check(owner, "requested");
  await press(owner, "تایید درخواست");
  await owner.getByRole("heading", { name: "منتظر اجاره‌کننده" }).waitFor();
  await renter.reload();
  await press(renter, "پرداخت آزمایشی");
  const code = latin(await renter.locator(".code").innerText());
  await check(renter, "code");
  await owner.reload();
  await owner.getByLabel("کد تحویل").fill("0000");
  await owner.getByLabel("عکس لباس موقع تحویل").setInputFiles([photo("wine-1"), photo("wine-2")]);
  await press(owner, "ثبت تحویل");
  await owner.getByText("کد تحویل درست نیست").waitFor();
  await owner.getByLabel("کد تحویل").fill(code);
  await press(owner, "ثبت تحویل");
  await owner.getByText("وقتی لباس برگشت").waitFor();
  await renter.reload();
  await renter.getByLabel("عکس رسید خشکشویی").setInputFiles(photo("navy-2"));
  await press(renter, "لباس را پس دادم");
  await renter.getByText("ودیعه کامل برمی‌گردد").first().waitFor();
  await owner.reload();
  return url;
}

try {
  const owner = await enter("09120000001", { width: 1280, height: 900 });
  const renter = await enter("09120000002", { width: 360, height: 780 });
  const support = await enter("09120000000", { width: 1280, height: 900 });
  await check(owner, "home");
  await check(renter, "home-phone");

  // A refused form keeps what was typed.
  await owner.goto(`${BASE}/garments/new`);
  const title = `پیراهن آزمایشی ${Date.now() % 10_000}`;
  await owner.getByLabel("عنوان").fill(title);
  await owner.getByLabel("سایز").selectOption("38");
  await owner.getByLabel("ارزش لباس (تومان)").fill("۱۰٬۰۰۰٬۰۰۰");
  await owner.getByLabel("اجاره برای یک مراسم (تومان)").fill("۱۰۰۰");
  await owner.getByLabel("عکس‌های لباس").setInputFiles([photo("wine-1"), photo("wine-2")]);
  await press(owner, "ثبت لباس");
  await owner.getByText("اجاره باید حداقل").waitFor();
  assert.equal(await owner.getByLabel("عنوان").inputValue(), title);
  await owner.getByLabel("اجاره برای یک مراسم (تومان)").fill("۲٬۰۰۰٬۰۰۰");
  await owner.getByLabel("عکس‌های لباس").setInputFiles(photo("wine-1"));
  await press(owner, "ثبت لباس");
  await owner.getByText("بین ۲ تا ۶ عکس بگذارید").waitFor();
  const fake = { name: "fake.jpg", mimeType: "image/jpeg", buffer: Buffer.from("not a photo") };
  await owner.getByLabel("عکس‌های لباس").setInputFiles([fake, fake]);
  await press(owner, "ثبت لباس");
  await owner.getByText("فقط عکس JPG").waitFor();
  assert.equal(await owner.getByLabel("عنوان").inputValue(), title);
  await owner.getByLabel("عکس‌های لباس").setInputFiles([photo("wine-1"), photo("wine-2")]);
  await check(owner, "new-garment");
  await press(owner, "ثبت لباس");
  await owner.waitForURL(/\/garments\/[0-9a-f-]{36}$/);
  const garmentUrl = owner.url();
  await owner.goto(BASE);
  await owner.getByRole("heading", { name: title }).waitFor();

  // The main path.
  await rent(owner, renter, garmentUrl, 2);
  await press(owner, "لباس سالم است");
  await owner.getByText("به صاحب لباس رسید").waitFor();
  assert.match(await owner.locator(".amounts").innerText(), /۱٬۷۰۰٬۰۰۰/);
  await check(owner, "settled");

  // The edge case: damage, objection, support decides.
  const url = await rent(owner, renter, garmentUrl, 12);
  await owner.getByText("لباس آسیب دیده است").click();
  await owner.getByLabel(/پارگی یا خرابی/).check();
  await owner.getByLabel("عکس خسارت").setInputFiles(photo("wine-2"));
  await owner.getByLabel("توضیح").fill("درز پهلو باز شده است");
  await check(owner, "damage-form");
  await press(owner, "اعلام خسارت");
  await owner.getByText("می‌تواند مبلغ را قبول کند").waitFor();
  await renter.goto(url);
  await renter.getByText("اعتراض دارم").click();
  await renter.getByLabel("چرا قبول ندارید؟").fill("درز از قبل ضعیف بود");
  await check(renter, "damage-phone");
  await press(renter, "فرستادن برای پشتیبانی");
  await renter.getByRole("heading", { name: "پشتیبانی در حال بررسی است" }).waitFor();
  await support.goto(`${BASE}/support`);
  await support.getByRole("heading", { name: title }).click();
  await support.getByLabel("مبلغی که از ودیعه کم می‌شود (تومان)").fill("1000000");
  await support.getByLabel("دلیل تصمیم").fill("ضعف درز در عکس تحویل دیده می‌شود");
  await check(support, "support");
  await press(support, "ثبت تصمیم و تسویه");
  await support.getByText("به اجاره‌کننده برگشت").waitFor();
  await renter.reload();
  assert.match(await renter.locator(".amounts").innerText(), /۴٬۰۰۰٬۰۰۰/);
  await check(renter, "resolved-phone");

  // Every page fits a phone and a desktop.
  for (const [page, size] of [[renter, "phone"], [owner, "desktop"]]) {
    for (const path of ["/", "/login", "/garments/new", "/rentals?tab=owner", "/rentals?tab=renter"]) {
      await page.goto(BASE + path);
      await check(page, `${size}${path.replace(/\W/g, "-")}`);
    }
    await page.goto(garmentUrl);
    await check(page, `${size}-garment`);
    await page.goto(url);
    await check(page, `${size}-rental`);
  }

  assert.deepEqual(problems, []);
  console.log("Main path and disputed damage: passed");
} finally {
  await browser.close();
}
