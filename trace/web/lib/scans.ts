import { supabase } from "@/lib/supabase";

export type ScanActivity = { scanned: number; recent: string[] };

/** How many of a batch's units have been scanned, and the latest scan times. Null if scan history isn't set up. */
export async function getScanActivity(batchId: string): Promise<ScanActivity | null> {
  const id = batchId.toLowerCase();
  const [count, recent] = await Promise.all([
    supabase.from("batch_scans").select("claimed_at", { count: "exact", head: true }).eq("batch_id", id),
    supabase.from("batch_scans").select("claimed_at").eq("batch_id", id).order("claimed_at", { ascending: false }).limit(8),
  ]);
  if (count.error || recent.error) return null;
  return { scanned: count.count ?? 0, recent: (recent.data ?? []).map((r) => r.claimed_at as string) };
}

/** Scan counts per batch and the latest scans across several batches (for the dashboard). */
export async function getScansForBatches(ids: string[]): Promise<{ perBatch: Record<string, number>; recent: { batchId: string; at: string }[] } | null> {
  if (!ids.length) return { perBatch: {}, recent: [] };
  const { data, error } = await supabase.from("batch_scans").select("batch_id,claimed_at").in("batch_id", ids.map((i) => i.toLowerCase())).order("claimed_at", { ascending: false }).limit(1000);
  if (error) return null;
  const perBatch: Record<string, number> = {};
  for (const r of data ?? []) perBatch[r.batch_id as string] = (perBatch[r.batch_id as string] ?? 0) + 1;
  return { perBatch, recent: (data ?? []).slice(0, 6).map((r) => ({ batchId: r.batch_id as string, at: r.claimed_at as string })) };
}
