import { adminClient } from "@/lib/server/admin";
import { json } from "@/lib/server/http";
import { authUser } from "@/lib/server/privy-auth";
import { rateLimit } from "@/lib/server/rate-limit";
import { isFreeHost, verifyHost } from "@/lib/verify-rules";
import { safeFetchText } from "@/lib/server/safe-fetch";

export const runtime = "nodejs";
export const maxDuration = 30;

/**
 * Checks that the producer controls the website on their profile. They publish their wallet address at
 * https://<site>/.well-known/trace.txt as the line  trace-verify:<wallet>  and we read it back.
 */
export async function POST(req: Request) {
  const auth = await authUser(req);
  if (auth === "not_configured") return json({ error: "not_configured" }, 503);
  if (!auth) return json({ error: "sign_in_required" }, 401);
  if (!(await rateLimit(`verify:${auth.userId}`, 10, 60 * 60_000))) return json({ error: "slow_down", message: "Too many checks. Try again in a little while." }, 429);

  const db = adminClient();
  if (!db) return json({ error: "not_configured" }, 503);
  const { data: p } = await db.from("profiles").select("wallet,website").eq("user_id", auth.userId).maybeSingle();
  if (!p?.website) return json({ verified: false, reason: "no_website", message: "Add and save your website first." });

  const host = verifyHost(p.website);
  if (!host) return json({ verified: false, reason: "bad_website", message: "That website address isn't valid." });
  if (isFreeHost(host)) return json({ verified: false, reason: "free_host", message: "Free hosting addresses can't be verified, because anyone can create one. Use your own domain." });
  const { data: owner } = await db.from("profiles").select("user_id").eq("verified_host", host).maybeSingle();
  if (owner && owner.user_id !== auth.userId) return json({ verified: false, reason: "already_verified", message: "That website is already verified by another account." });

  const url = new URL("/.well-known/trace.txt", p.website).toString();
  let text: string;
  try {
    const res = await safeFetchText(url);
    if (res.status !== 200) return json({ verified: false, reason: "not_found", message: "We couldn't find the file at that address yet." });
    text = res.text;
  } catch {
    return json({ verified: false, reason: "unreachable", message: "We couldn't reach your website. Check the address and that the file is public." });
  }

  const expected = `trace-verify:${String(p.wallet).toLowerCase()}`;
  const ok = text.split(/\r?\n/).some((l) => l.trim().toLowerCase() === expected);
  if (!ok) return json({ verified: false, reason: "mismatch", message: "The file is there, but it doesn't contain your line." });

  const { error } = await db.from("profiles").update({ website_verified_at: new Date().toISOString(), verified_host: host }).eq("user_id", auth.userId);
  if (error) return json({ verified: false, reason: "already_verified", message: "That website is already verified by another account." });
  return json({ verified: true });
}
