export const PHOTO_BUCKET = "batch-photos";
export const PHOTO_MAX_BYTES = 1_000_000;

/** Only photos stored in our own public bucket are allowed, so a batch can't point at a tracking pixel or a random site. */
export function isAllowedPhoto(url: string, supabaseUrl: string | undefined): boolean {
  if (!supabaseUrl) return false;
  try {
    const u = new URL(url);
    const base = new URL(supabaseUrl);
    return u.protocol === "https:" && u.host === base.host && u.pathname.startsWith(`/storage/v1/object/public/${PHOTO_BUCKET}/`) && url.length <= 300;
  } catch {
    return false;
  }
}

/** Recognises JPEG and WebP by their first bytes (never trust the file name or declared type). */
export function sniffImage(b: Uint8Array): "jpeg" | "webp" | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (b.length > 12 && String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return "webp";
  return null;
}
