import { PHOTO_BUCKET, PHOTO_MAX_BYTES, sniffImage } from "@/lib/photo";
import { adminClient } from "@/lib/server/admin";
import { json } from "@/lib/server/http";
import { authUser } from "@/lib/server/privy-auth";
import { rateLimit } from "@/lib/server/rate-limit";

export const runtime = "nodejs";

/** Uploads one product photo for a signed-in producer. Size, type and rate are checked here, not in the browser. */
export async function POST(req: Request) {
  const auth = await authUser(req);
  if (auth === "not_configured") return json({ error: "not_configured", message: "Photo upload isn't switched on yet." }, 503);
  if (!auth) return json({ error: "sign_in_required", message: "Please sign in again." }, 401);
  if (!(await rateLimit(`photo:${auth.userId}`, 15, 60 * 60_000))) return json({ error: "slow_down", message: "Too many uploads. Try again in a little while." }, 429);

  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > PHOTO_MAX_BYTES + 1024) return json({ error: "too_large", message: "That picture is too large." }, 413);
  const bytes = new Uint8Array(await req.arrayBuffer());
  if (bytes.length === 0 || bytes.length > PHOTO_MAX_BYTES) return json({ error: "too_large", message: "That picture is too large." }, 413);
  const kind = sniffImage(bytes);
  if (!kind) return json({ error: "bad_type", message: "Please upload a JPG or WebP picture." }, 415);

  const db = adminClient();
  if (!db) return json({ error: "not_configured", message: "Photo upload isn't switched on yet." }, 503);

  const folder = auth.userId.replace(/[^a-zA-Z0-9]/g, "").slice(0, 40) || "user";
  const path = `${folder}/${crypto.randomUUID()}.${kind === "jpeg" ? "jpg" : "webp"}`;
  const { error } = await db.storage.from(PHOTO_BUCKET).upload(path, bytes, { contentType: kind === "jpeg" ? "image/jpeg" : "image/webp", cacheControl: "31536000", upsert: false });
  if (error) {
    console.error("[photo] upload failed:", error.message);
    return json({ error: "upload_failed", message: "The upload didn't work. Please try again." }, 502);
  }
  const { data } = db.storage.from(PHOTO_BUCKET).getPublicUrl(path);
  return json({ url: data.publicUrl });
}
