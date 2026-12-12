import "server-only";
import { memoryLimit } from "@/lib/memory-limit";
import { adminClient } from "@/lib/server/admin";

/**
 * Counts one request against `key` and says whether it's still within `limit` per `windowMs`.
 * Counts live in Supabase (`rate_hit`), so they survive redeploys and are shared by every server instance.
 * If the database function isn't there yet (migration not applied) or errors, it falls back to a per-instance
 * in-memory counter instead of blocking everyone.
 */
export async function rateLimit(key: string, limit: number, windowMs: number): Promise<boolean> {
  const db = adminClient();
  if (db) {
    const { data, error } = await db.rpc("rate_hit", { p_key: key, p_limit: limit, p_window_seconds: Math.max(1, Math.ceil(windowMs / 1000)) });
    if (!error && typeof data === "boolean") return data;
  }
  return memoryLimit(key, limit, windowMs);
}

export function clientIp(req: Request): string {
  const xf = req.headers.get("x-forwarded-for");
  return (xf?.split(",")[0] ?? req.headers.get("x-real-ip") ?? "unknown").trim();
}
