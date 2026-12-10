import { bytesToHex, type Hex } from "viem";
import { leafOf, rootOf } from "@/lib/merkle";

export const MAX_UNITS = 200;

function randomBytes32(): Hex {
  const b = new Uint8Array(32);
  crypto.getRandomValues(b); // cryptographically secure; the contract requires full-entropy codes
  return bytesToHex(b);
}

/** Non-zero random salt for deriving the batch id. */
export function generateSalt(): Hex {
  let s = randomBytes32();
  while (/^0x0+$/.test(s)) s = randomBytes32();
  return s;
}

/** One secret 32-byte code per unit. These are shown once and never stored on the server. */
export function generateUnitCodes(count: number): Hex[] {
  if (!Number.isInteger(count) || count < 1 || count > MAX_UNITS) {
    throw new Error(`Units must be a whole number from 1 to ${MAX_UNITS}.`);
  }
  return Array.from({ length: count }, randomBytes32);
}

export function buildBatchTree(codes: Hex[]) {
  const leaves = codes.map(leafOf);
  return { leaves, root: rootOf(leaves) };
}

/** What goes in each unit's QR code. The scan page and the claim API both understand it. */
export function unitLink(origin: string, batchId: Hex, unitCode: Hex): string {
  return `${origin}/scan?batch=${batchId}&code=${unitCode}`;
}
