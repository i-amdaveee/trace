export type Profile = { username: string; email: string; company: string; website: string; contact: string };
export type PublicProfile = { username: string; wallet: string; company: string | null; website: string | null; contact: string | null };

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
  const { supabase } = await import("@/lib/supabase"); // lazy: keeps the validation rules importable without Supabase env
  const { data } = await supabase.from("public_profiles").select("username,wallet,company,website,contact").ilike("username", username.trim().replace(/^@/, "")).maybeSingle();
  return (data as PublicProfile | null) ?? null;
}
