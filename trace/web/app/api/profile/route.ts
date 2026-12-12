import { getAddress, isAddress } from "viem";
import { normalizeWebsite, RESERVED, USERNAME_RE } from "@/lib/profile";
import { identityChanged, nameLockedUntil, fmtUnlock, NAME_LOCK_DAYS } from "@/lib/name-lock";
import { adminClient } from "@/lib/server/admin";
import { json, readJson } from "@/lib/server/http";
import { authUser } from "@/lib/server/privy-auth";
import { rateLimit } from "@/lib/server/rate-limit";

export const runtime = "nodejs";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type Row = { username: string; email: string; company: string | null; website: string | null; contact: string | null; website_verified_at: string | null };
const shape = (r: Row) => ({ username: r.username, email: r.email, company: r.company ?? "", website: r.website ?? "", contact: r.contact ?? "", websiteVerified: !!r.website_verified_at });

/** Your own profile, email included. */
export async function GET(req: Request) {
  const auth = await authUser(req);
  if (auth === "not_configured") return json({ error: "not_configured" }, 503);
  if (!auth) return json({ error: "sign_in_required" }, 401);
  const db = adminClient();
  if (!db) return json({ error: "not_configured" }, 503);
  let { data, error } = await db.from("profiles").select("username,email,company,website,contact,website_verified_at,identity_set_at").eq("user_id", auth.userId).maybeSingle();
  if (error) ({ data, error } = await db.from("profiles").select("username,email,company,website,contact,website_verified_at").eq("user_id", auth.userId).maybeSingle()); // name-lock migration not applied yet
  const lock = nameLockedUntil((data as { identity_set_at?: string } | null)?.identity_set_at);
  return json({ profile: data ? { ...shape(data as Row), identityLockedUntil: lock ? new Date(lock).toISOString() : null } : null });
}

/** Creates or updates your profile. Username and email are required. */
export async function POST(req: Request) {
  const auth = await authUser(req);
  if (auth === "not_configured") return json({ error: "not_configured" }, 503);
  if (!auth) return json({ error: "sign_in_required" }, 401);
  if (!(await rateLimit(`profile:${auth.userId}`, 20, 60 * 60_000))) return json({ error: "slow_down" }, 429);

  const b = await readJson(req);
  if (!b || typeof b.address !== "string" || !isAddress(b.address)) return json({ error: "bad_address" }, 400);
  const wallet = getAddress(b.address);
  if (!auth.wallets.includes(wallet)) return json({ error: "not_your_wallet" }, 403);

  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const username = str(b.username).toLowerCase();
  const email = str(b.email);
  const company = str(b.company);
  const contact = str(b.contact);
  const website = normalizeWebsite(str(b.website));
  if (!USERNAME_RE.test(username) || RESERVED.has(username)) return json({ error: "bad_username", message: "Choose a different username." }, 400);
  if (!EMAIL_RE.test(email) || email.length > 120) return json({ error: "bad_email", message: "Enter a valid email address." }, 400);
  if (company.length > 80 || contact.length > 120) return json({ error: "too_long" }, 400);
  if (website === null) return json({ error: "bad_website", message: "Enter a valid website address." }, 400);

  const db = adminClient();
  if (!db) return json({ error: "not_configured" }, 503);

  const { data: taken } = await db.from("profiles").select("user_id").ilike("username", username).maybeSingle();
  if (taken && taken.user_id !== auth.userId) return json({ error: "username_taken", message: "That username is taken." }, 409);

  // Read what is stored now (falls back if the name-lock column doesn't exist yet).
  let hasLockColumn = true;
  let cur = await db.from("profiles").select("website,username,company,identity_set_at").eq("user_id", auth.userId).maybeSingle();
  if (cur.error) {
    hasLockColumn = false;
    cur = (await db.from("profiles").select("website,username,company").eq("user_id", auth.userId).maybeSingle()) as typeof cur;
  }
  const current = cur.data as { website: string | null; username: string; company: string | null; identity_set_at?: string | null } | null;

  // The username and company name are locked for 14 days after they are set.
  const nameChanged = identityChanged(current, { username, company });
  if (current && nameChanged && hasLockColumn) {
    const until = nameLockedUntil(current.identity_set_at);
    if (until) return json({ error: "name_locked", unlocksAt: new Date(until).toISOString(), message: `Your username and company name can't be changed for ${NAME_LOCK_DAYS} days after you set them. You can change them again on ${fmtUnlock(until)}.` }, 403);
  }

  // Changing the website cancels the old verification.
  const websiteChanged = !!current && (current.website ?? "") !== (website ?? "");
  const { error } = await db.from("profiles").upsert(
    { user_id: auth.userId, wallet: wallet.toLowerCase(), username, email, company: company || null, website: website || null, contact: contact || null, updated_at: new Date().toISOString(), ...(websiteChanged ? { website_verified_at: null, verified_host: null } : {}), ...(hasLockColumn && nameChanged ? { identity_set_at: new Date().toISOString() } : {}) },
    { onConflict: "user_id" },
  );
  if (error) {
    if (error.code === "23505") return json({ error: "username_taken", message: "That username is taken." }, 409);
    return json({ error: "db_error", message: error.message }, 500);
  }
  return json({ ok: true });
}
