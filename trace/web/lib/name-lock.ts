export const NAME_LOCK_DAYS = 14;
const DAY = 86_400_000;

/** When the username/company name can next be changed, or null if it can be changed now. */
export function nameLockedUntil(setAt: string | null | undefined, now = Date.now()): number | null {
  if (!setAt) return null;
  const t = Date.parse(setAt);
  if (!Number.isFinite(t)) return null;
  const until = t + NAME_LOCK_DAYS * DAY;
  return until > now ? until : null;
}

/** Did the username or company name change? (Email, website and contact are free to change at any time.) */
export function identityChanged(prev: { username: string; company?: string | null } | null, next: { username: string; company?: string | null }): boolean {
  if (!prev) return true;
  return prev.username.toLowerCase() !== next.username.toLowerCase() || (prev.company ?? "").trim() !== (next.company ?? "").trim();
}

export const fmtUnlock = (ms: number) => new Date(ms).toLocaleDateString(undefined, { dateStyle: "medium" });
