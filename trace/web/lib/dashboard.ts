import { derivedStatus } from "@/lib/batch-status";
import type { BatchRow } from "@/lib/batches";

export type Summary = { batches: number; units: number; scanned: number; scannedPct: number; reported: BatchRow[]; recalled: BatchRow[] };

/** Totals shown on the dashboard tiles. `perBatch` maps lowercase batch id to units scanned. */
export function summarize(batches: BatchRow[], perBatch: Record<string, number>): Summary {
  const units = batches.reduce((n, b) => n + b.numUnits, 0);
  const scanned = batches.reduce((n, b) => n + Math.min(b.numUnits, perBatch[b.batchId.toLowerCase()] ?? 0), 0);
  return {
    batches: batches.length,
    units,
    scanned,
    scannedPct: units ? Math.round((scanned / units) * 100) : 0,
    reported: batches.filter((b) => derivedStatus(b) === "reported"),
    recalled: batches.filter((b) => derivedStatus(b) === "recalled"),
  };
}

/** "5 min ago", "3 h ago", "2 days ago". */
export function ago(iso: string, now = Date.now()): string {
  const d = Math.max(0, Math.floor((now - Date.parse(iso)) / 1000));
  if (d < 60) return "just now";
  if (d < 3600) return `${Math.floor(d / 60)} min ago`;
  if (d < 86400) return `${Math.floor(d / 3600)} h ago`;
  return `${Math.floor(d / 86400)} days ago`;
}
