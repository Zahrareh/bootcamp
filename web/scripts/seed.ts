/** Fills an empty database with sample garments: npm run seed */
import { randomUUID } from "node:crypto";
import { copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { supportPhone } from "../src/config/brand.ts";
import { saveUser } from "../src/lib/accounts.ts";
import { dataDir } from "../src/lib/db.ts";
import { createGarment, listGarments } from "../src/lib/store.ts";

const now = Date.now();
if (listGarments({}, now).length > 0) {
  console.log("The database already has garments. Nothing was changed.");
  process.exit();
}

const sara = saveUser("09120000001", "سارا");
const niloofar = saveUser("09120000003", "نیلوفر");
saveUser("09120000002", "مریم");
saveUser(supportPhone, "پشتیبانی");

const samples = [
  { image: "black", owner: niloofar, title: "پیراهن مشکی یقه‌هالتر", size: 40, value: 12_000_000, rent: 2_400_000, flaws: "" },
  { image: "lilac", owner: sara, title: "لباس پفی یاسی", size: 36, value: 18_000_000, rent: 3_500_000, flaws: "یک سنگ‌دوزی پشت لباس افتاده است." },
  { image: "champagne", owner: niloofar, title: "پیراهن ساتن شامپاینی", size: 38, value: 14_000_000, rent: 2_800_000, flaws: "" },
  { image: "navy", owner: sara, title: "پیراهن شب سرمه‌ای", size: 42, value: 10_000_000, rent: 2_000_000, flaws: "" },
  { image: "wine", owner: niloofar, title: "پیراهن مدل ماهی زرشکی", size: 38, value: 16_000_000, rent: 3_200_000, flaws: "زیپ کمی سفت است." },
  { image: "emerald", owner: sara, title: "پیراهن شب زمردی", size: 38, value: 15_000_000, rent: 3_000_000, flaws: "" },
];

mkdirSync(join(dataDir, "photos"), { recursive: true });
samples.forEach(({ image, owner, ...fields }, index) => {
  const photos = [1, 2].map((number) => {
    const name = `${randomUUID()}.jpg`;
    copyFileSync(join(import.meta.dirname, `../seed/${image}-${number}.jpg`), join(dataDir, "photos", name));
    return name;
  });
  createGarment(owner.id, randomUUID(), { ...fields, blocked: [] }, photos, now + index);
});
console.log(`Added ${samples.length} sample garments.`);
