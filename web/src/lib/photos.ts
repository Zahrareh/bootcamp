import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { dataDir } from "./db.ts";
import { RuleError } from "./rentals.ts";

/** Photo storage. Replace the bodies of these functions to move to cloud storage. */
const folder = join(dataDir, "photos");
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

/** Decides the type from the file's bytes, not from the name the browser sent. */
export function photoType(bytes: Buffer): string | null {
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "jpg";
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (bytes.toString("latin1", 0, 4) === "RIFF" && bytes.toString("latin1", 8, 12) === "WEBP") return "webp";
  return null;
}

export async function savePhotos(files: File[]): Promise<string[]> {
  const checked = await Promise.all(files.map(async (file) => {
    if (file.size > MAX_PHOTO_BYTES) throw new RuleError("هر عکس باید کمتر از ۵ مگابایت باشد.", "photos");
    const bytes = Buffer.from(await file.arrayBuffer());
    const type = photoType(bytes);
    if (!type) throw new RuleError("فقط عکس JPG، PNG یا WebP قبول می‌شود.", "photos");
    return { name: `${randomUUID()}.${type}`, bytes };
  }));
  await mkdir(folder, { recursive: true });
  await Promise.all(checked.map((photo) => writeFile(join(folder, photo.name), photo.bytes)));
  return checked.map((photo) => photo.name);
}

export async function deletePhotos(names: string[]): Promise<void> {
  await Promise.all(names.map((name) => rm(join(folder, name), { force: true })));
}

export async function readPhoto(name: string): Promise<{ bytes: Buffer; type: string } | null> {
  const match = /^[0-9a-f-]{36}\.(jpg|png|webp)$/.exec(name);
  if (!match) return null;
  try {
    return { bytes: await readFile(join(folder, name)), type: TYPES[match[1]] };
  } catch {
    return null;
  }
}
