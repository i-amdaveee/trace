/** A random id kept in this browser, used to count each device once on reports. Not tied to a person. */
export function deviceId(): string {
  try {
    const k = "trace:device";
    let id = localStorage.getItem(k);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(k, id);
    }
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

/** Unit codes for a just-registered batch live only in this browser tab's session storage. */
const key = (batchId: string) => `trace:codes:${batchId.toLowerCase()}`;
export type SavedCodes = { productName: string; codes: string[]; origin: string };
export function saveCodes(batchId: string, v: SavedCodes) {
  try {
    sessionStorage.setItem(key(batchId), JSON.stringify(v));
  } catch {
    /* storage unavailable: the codes are still on screen */
  }
}
export function loadCodesRaw(batchId: string): string | null {
  try {
    return sessionStorage.getItem(key(batchId));
  } catch {
    return null;
  }
}
export function parseCodes(raw: string | null): SavedCodes | null {
  try {
    return raw ? (JSON.parse(raw) as SavedCodes) : null;
  } catch {
    return null;
  }
}
