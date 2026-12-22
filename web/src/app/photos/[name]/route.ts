import { readPhoto } from "@/lib/photos";
import { currentUser } from "@/lib/session";
import { canSeePhoto } from "@/lib/store";

export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const photo = canSeePhoto(name, await currentUser()) ? await readPhoto(name) : null;
  if (!photo) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(photo.bytes), {
    headers: {
      "Content-Type": photo.type,
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
