export type Profile = { username: string; email: string; company: string; website: string; contact: string; websiteVerified?: boolean; identityLockedUntil?: string | null };
export type PublicProfile = { username: string; wallet: string; company: string | null; website: string | null; contact: string | null; website_verified: boolean; trace_approved: boolean };

export const USERNAME_RE = /^[a-z0-9][a-z0-9-]{1,18}[a-z0-9]$/;
export const RESERVED = new Set(["admin", "trace", "support", "help", "root", "system", "official", "team", "staff", "null", "undefined"]);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Turns what people type ("example.com") into a clean https link, or null if it isn't one. */
export function normalizeWebsite(v: string): string | null {
  const t = v.trim();
  if (!t) return "";
  try {
    const u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`);
    return u.hostname.includes(".") ? u.toString().replace(/\/$/, "") : null;
  } catch {
    return null;
  }
}

export type ProfileErrors = Partial<Record<keyof Profile, string>>;

export function validateProfile(p: Profile): ProfileErrors {
  const e: ProfileErrors = {};
  const u = p.username.trim().toLowerCase();
  if (!USERNAME_RE.test(u)) e.username = "Use 3 to 20 letters, numbers or hyphens. It can't start or end with a hyphen.";
  else if (RESERVED.has(u)) e.username = "That name is reserved. Try another.";
  if (!EMAIL_RE.test(p.email.trim()) || p.email.length > 120) e.email = "Enter a valid email address.";
  if (p.company.trim().length > 80) e.company = "Keep it under 80 characters.";
  if (p.website.trim() && normalizeWebsite(p.website) === null) e.website = "Enter a website address, like example.com.";
  if (p.contact.trim().length > 120) e.contact = "Keep it under 120 characters.";
  return e;
}

/** Your own full profile (including the private email). Needs a Privy access token. */
export async function getMyProfile(token: string | null): Promise<Profile | null> {
  if (!token) return null;
  const res = await fetch("/api/profile", { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) return null;
  const { profile } = (await res.json()) as { profile: Profile | null };
  return profile;
}

/** Public lookup by username, used to hand a batch over to "@name". */
export async function profileByUsername(username: string): Promise<PublicProfile | null> {
  return publicProfile((q) => q.ilike("username", username.trim().replace(/^@/, "")));
}

const FULL = "username,wallet,company,website,contact,website_verified,trace_approved";
const BASIC = "username,wallet,company,website,contact"; // works even before the newest migrations are applied

type Query = { ilike: (c: string, v: string) => Query; eq: (c: string, v: string) => Query; maybeSingle: () => PromiseLike<{ data: unknown; error: unknown }> };

async function publicProfile(filter: (q: Query) => Query): Promise<PublicProfile | null> {
  const { supabase } = await import("@/lib/supabase"); // lazy: keeps the validation rules importable without Supabase env
  const run = (cols: string) => filter(supabase.from("public_profiles").select(cols) as unknown as Query).maybeSingle();
  let { data, error } = await run(FULL);
  if (error) ({ data, error } = await run(BASIC));
  if (error || !data) return null;
  const d = data as Partial<PublicProfile> & Pick<PublicProfile, "username" | "wallet">;
  return { company: null, website: null, contact: null, website_verified: false, trace_approved: false, ...d } as PublicProfile;
}

/** Public profile for a wallet, if that wallet has one. */
export async function profileByWallet(wallet: string): Promise<PublicProfile | null> {
  return publicProfile((q) => q.eq("wallet", wallet.toLowerCase()));
}

/** A producer's track record, counted from the batches they registered. */
export async function producerRecord(wallet: string): Promise<{ batches: number; recalled: number }> {
  const { supabase } = await import("@/lib/supabase");
  const all = await supabase.from("batch_metadata").select("batch_id", { count: "exact", head: true }).ilike("registrant", wallet);
  const rec = await supabase.from("batch_metadata").select("batch_id", { count: "exact", head: true }).ilike("registrant", wallet).eq("status", "recalled");
  return { batches: all.count ?? 0, recalled: rec.count ?? 0 };
}

/** The exact line a producer publishes at /.well-known/trace.txt to prove they own their site. */
export const verifyLine = (wallet: string) => `trace-verify:${wallet.toLowerCase()}`;
