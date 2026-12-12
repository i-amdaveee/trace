import { PHOTO_MAX_BYTES } from "@/lib/photo";

/** Shrinks a picked image to at most 1024px and re-encodes it as JPEG, so uploads are small and always safe. */
export async function prepareImage(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose a picture.");
  if (file.size > 20_000_000) throw new Error("That picture is too large. Choose one under 20 MB.");
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("We couldn't read that picture. Try a JPG or PNG.");
  }
  const scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser can't process pictures.");
  ctx.fillStyle = "#ffffff"; // flatten transparency
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  for (const q of [0.85, 0.7, 0.55, 0.4]) {
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", q));
    if (blob && blob.size <= PHOTO_MAX_BYTES) return blob;
  }
  throw new Error("That picture is too detailed to upload. Try a smaller one.");
}

export async function uploadPhoto(blob: Blob, token: string | null): Promise<string> {
  if (!token) throw new Error("Please sign in again.");
  const res = await fetch("/api/photo", { method: "POST", headers: { "Content-Type": "image/jpeg", Authorization: `Bearer ${token}` }, body: blob });
  const out = (await res.json().catch(() => ({}))) as { url?: string; message?: string };
  if (!res.ok || !out.url) throw new Error(out.message ?? "The upload didn't work. Please try again.");
  return out.url;
}
