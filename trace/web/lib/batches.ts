import { supabase } from "@/lib/supabase";

export type BatchRow = {
  batchId: string;
  productName: string;
  category: string;
  description: string;
  producerName: string;
  registrant: string;
  currentHolder: string;
  numUnits: number;
  expiry: number;
  status: "active" | "recalled";
  createdAt: string;
  flagCount: number;
};

export type TransferRow = { id: number; from: string; to: string; status: "proposed" | "accepted" | "cancelled"; txHash: string | null; createdAt: string };

export type DerivedStatus = "recalled" | "expired" | "reported" | "active";

export function derivedStatus(b: Pick<BatchRow, "status" | "expiry" | "flagCount">): DerivedStatus {
  if (b.status === "recalled") return "recalled";
  if (b.expiry > 0 && b.expiry * 1000 < Date.now()) return "expired";
  if (b.flagCount > 0) return "reported";
  return "active";
}

/** Plain-language meaning of each label, for tooltips and the "How Trace works" page. */
export const STATUS_HELP: Record<DerivedStatus, string> = {
  active: "Registered by its maker and in good standing. Scanning a unit confirms it's genuine.",
  reported: "Shoppers have flagged a problem with this batch. Treat it with care.",
  recalled: "The maker has pulled this batch. Please don't use it.",
  expired: "Past its expiry date.",
};

export const STATUS_LABEL: Record<DerivedStatus, string> = { active: "Active", recalled: "Recalled", expired: "Expired", reported: "Reported" };

const BASE_COLUMNS = "batch_id,product_name,category,description,producer_name,registrant,current_holder,num_units,expiry,created_at";
// `status` only exists once the second migration is applied; fall back without it so pages still load.
const COLUMNS = `${BASE_COLUMNS},status`;

type Raw = {
  batch_id: string; product_name: string; category: string; description: string; producer_name: string;
  registrant: string; current_holder: string; num_units: number; expiry: number | string; status: string; created_at: string;
};

async function withFlags(rows: Raw[]): Promise<BatchRow[]> {
  const ids = rows.map((r) => r.batch_id);
  const counts = new Map<string, number>();
  if (ids.length) {
    const { data } = await supabase.from("batch_flag_counts").select("batch_id,flag_count").in("batch_id", ids);
    (data ?? []).forEach((c) => counts.set(c.batch_id, c.flag_count));
  }
  return rows.map((r) => ({
    batchId: r.batch_id,
    productName: r.product_name,
    category: r.category,
    description: r.description,
    producerName: r.producer_name,
    registrant: r.registrant,
    currentHolder: r.current_holder,
    numUnits: r.num_units,
    expiry: Number(r.expiry),
    status: r.status === "recalled" ? "recalled" : "active",
    createdAt: r.created_at,
    flagCount: counts.get(r.batch_id) ?? 0,
  }));
}

export async function listBatches(opts: { limit?: number; mine?: string } = {}): Promise<BatchRow[]> {
  const run = (cols: string) => {
    let q = supabase.from("batch_metadata").select(cols).order("created_at", { ascending: false }).limit(opts.limit ?? 50);
    if (opts.mine) q = q.or(`current_holder.ilike.${opts.mine},registrant.ilike.${opts.mine}`);
    return q;
  };
  let { data, error } = await run(COLUMNS);
  if (error) ({ data, error } = await run(BASE_COLUMNS));
  if (error) throw new Error("Couldn't load batches.");
  return withFlags((data ?? []) as unknown as Raw[]);
}

export async function getBatch(batchId: string): Promise<{ batch: BatchRow; transfers: TransferRow[] } | null> {
  const id = batchId.toLowerCase();
  const one = (cols: string) => supabase.from("batch_metadata").select(cols).eq("batch_id", id).maybeSingle();
  let { data, error } = await one(COLUMNS);
  if (error) ({ data, error } = await one(BASE_COLUMNS));
  if (error) throw new Error("Couldn't load this batch.");
  if (!data) return null;
  const [batch] = await withFlags([data as unknown as Raw]);
  const { data: t } = await supabase.from("transfers").select("id,from_address,to_address,status,tx_hash,created_at").eq("batch_id", id).order("id", { ascending: true });
  const transfers = (t ?? []).map((x) => ({ id: x.id, from: x.from_address, to: x.to_address, status: x.status as TransferRow["status"], txHash: x.tx_hash, createdAt: x.created_at }));
  return { batch, transfers };
}

/** Batches waiting for `address` to accept a custody transfer. */
export async function pendingFor(address: string): Promise<BatchRow[]> {
  const { data } = await supabase.from("transfers").select("batch_id,id").ilike("to_address", address).eq("status", "proposed").order("id", { ascending: false });
  const ids = [...new Set((data ?? []).map((r) => r.batch_id))];
  const out: BatchRow[] = [];
  for (const id of ids) {
    const full = await getBatch(id);
    const latest = full?.transfers.at(-1);
    if (full && latest?.status === "proposed" && latest.to.toLowerCase() === address.toLowerCase()) out.push(full.batch);
  }
  return out;
}
