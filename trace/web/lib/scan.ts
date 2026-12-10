import { supabase } from "@/lib/supabase";

export type ScanTarget = { batchId: string; unitCode?: string };

const HEX32 = /0x[0-9a-fA-F]{64}/g;

/**
 * Reads whatever a QR code or pasted text contains and pulls out the batch id
 * (and the unit code, if present). Accepts:
 *  - a link:      https://site/scan?batch=0x..&code=0x..
 *  - a short form: trace:0xBATCH:0xCODE
 *  - a bare batch id: 0x...
 */
export function parseScan(input: string): ScanTarget | null {
  const text = input.trim();
  if (!text) return null;

  try {
    const url = new URL(text);
    const batch = url.searchParams.get("batch") ?? url.searchParams.get("b");
    const code = url.searchParams.get("code") ?? url.searchParams.get("u");
    if (batch && /^0x[0-9a-fA-F]{64}$/.test(batch)) {
      return { batchId: batch.toLowerCase(), unitCode: code && /^0x[0-9a-fA-F]{64}$/.test(code) ? code.toLowerCase() : undefined };
    }
  } catch {
    /* not a URL */
  }

  const found = text.match(HEX32);
  if (!found) return null;
  return { batchId: found[0].toLowerCase(), unitCode: found[1]?.toLowerCase() };
}

export type BatchInfo = {
  batchId: string;
  productName: string;
  category: string;
  description: string;
  producerName: string;
  currentHolder: string;
  numUnits: number;
  expiry: number;
  createdAt: string;
  flagCount: number;
};

export type ScanResult =
  | { status: "verified"; batch: BatchInfo }
  | { status: "reported"; batch: BatchInfo }
  | { status: "expired"; batch: BatchInfo }
  | { status: "not_found" }
  | { status: "error"; message: string };

/** A batch flagged by this many distinct devices shows a caution to buyers. */
export const FLAG_WARNING_THRESHOLD = 1;

export async function lookupBatch(batchId: string): Promise<ScanResult> {
  const id = batchId.toLowerCase();
  const { data, error } = await supabase
    .from("batch_metadata")
    .select("batch_id,product_name,category,description,producer_name,current_holder,num_units,expiry,created_at")
    .eq("batch_id", id)
    .maybeSingle();

  if (error) return { status: "error", message: "We couldn't reach the record. Please try again." };
  if (!data) return { status: "not_found" };

  const { data: flags } = await supabase.from("batch_flag_counts").select("flag_count").eq("batch_id", id).maybeSingle();

  const batch: BatchInfo = {
    batchId: data.batch_id,
    productName: data.product_name,
    category: data.category,
    description: data.description,
    producerName: data.producer_name,
    currentHolder: data.current_holder,
    numUnits: data.num_units,
    expiry: Number(data.expiry),
    createdAt: data.created_at,
    flagCount: flags?.flag_count ?? 0,
  };

  if (batch.expiry > 0 && batch.expiry * 1000 < Date.now()) return { status: "expired", batch };
  if (batch.flagCount >= FLAG_WARNING_THRESHOLD) return { status: "reported", batch };
  return { status: "verified", batch };
}

/** Sample data for design review in development only (/scan?demo=verified). */
export function demoResult(kind: string): ScanResult | null {
  const batch: BatchInfo = {
    batchId: "0x" + "ab12".repeat(16),
    productName: "Highland Honey, 500g",
    category: "Food",
    description: "Raw wildflower honey, single apiary.",
    producerName: "Mara Apiaries",
    currentHolder: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
    numUnits: 120,
    expiry: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 300,
    createdAt: new Date(Date.now() - 86400000 * 12).toISOString(),
    flagCount: 0,
  };
  switch (kind) {
    case "verified": return { status: "verified", batch };
    case "reported": return { status: "reported", batch: { ...batch, flagCount: 4 } };
    case "expired": return { status: "expired", batch: { ...batch, expiry: Math.floor(Date.now() / 1000) - 86400 * 30 } };
    case "not_found": return { status: "not_found" };
    default: return null;
  }
}
