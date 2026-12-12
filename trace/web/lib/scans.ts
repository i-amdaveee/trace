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
