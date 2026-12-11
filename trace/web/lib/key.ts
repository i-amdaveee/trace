/** Cleans up a private key pasted into an environment variable: trims spaces/quotes and adds the 0x prefix if missing. */
export function normalizePrivateKey(raw: string | undefined): `0x${string}` | null {
  if (!raw) return null;
  const k = raw.trim().replace(/^["']+|["']+$/g, "").trim();
  const hex = k.startsWith("0x") || k.startsWith("0X") ? k.slice(2) : k;
  return /^[0-9a-fA-F]{64}$/.test(hex) ? (`0x${hex}` as `0x${string}`) : null;
}
