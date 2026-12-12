import { keccak256, toBytes } from "viem";

/**
 * Remembers, on this device only, which unit codes this person scanned first. That lets them scan again
 * (to show a friend, or check at home) and still see "genuine, you checked this", instead of a scary
 * "already used". Nothing leaves the device, and only a hash of the code is kept.
 */
const key = (batchId: string, code: string) => `trace:claimed:${keccak256(toBytes(`${batchId.toLowerCase()}:${code.toLowerCase()}`)).slice(2, 34)}`;

export function rememberClaim(batchId: string, code: string, claimedAtSec: number) {
  try {
    localStorage.setItem(key(batchId, code), String(claimedAtSec));
  } catch {
    /* private mode or storage full: fine, we just won't remember */
  }
}

export function recallClaim(batchId: string, code: string): number | null {
  try {
    const v = localStorage.getItem(key(batchId, code));
    const n = v ? Number(v) : NaN;
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}
