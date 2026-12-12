import { getAddress, type Hex } from "viem";
import { BatchStatus, batchRegistryAbi, getPublicClient, registryAddress } from "@/lib/chain";
import { rootOf } from "@/lib/merkle";
import { hashMetadata, validateMetadata, type BatchMetadata } from "@/lib/metadata";
import { adminClient } from "@/lib/server/admin";
import { isHex32, json, readJson } from "@/lib/server/http";
import { clientIp, rateLimit } from "@/lib/server/rate-limit";

export const runtime = "nodejs";

/**
 * Saves a batch's readable details after it was registered on-chain.
 * Nobody has to be logged in: the chain is the check. The details must hash to the on-chain
 * metadataHash and the leaves must rebuild the on-chain unitsRoot, so only the real producer's
 * data can ever be stored, and first-write-wins cannot be abused to store different data.
 */
export async function POST(req: Request) {
  if (!(await rateLimit(`batches:${clientIp(req)}`, 20, 60_000))) return json({ error: "slow_down" }, 429);
  const body = await readJson(req);
  if (!body) return json({ error: "bad_request" }, 400);

  const { batchId, metadata, leaves, txHash } = body as { batchId?: unknown; metadata?: Partial<BatchMetadata>; leaves?: unknown; txHash?: unknown };
  if (!isHex32(batchId)) return json({ error: "bad_batch_id" }, 400);
  const metaError = metadata ? validateMetadata(metadata) : "Missing details.";
  if (metaError) return json({ error: "bad_metadata", message: metaError }, 400);
  if (!Array.isArray(leaves) || leaves.length < 1 || leaves.length > 200 || !leaves.every(isHex32)) return json({ error: "bad_leaves" }, 400);

  const registry = registryAddress();
  const db = adminClient();
  if (!registry || !db) return json({ error: "not_configured" }, 503);

  const m = metadata as BatchMetadata;
  const chain = await getPublicClient()
    .readContract({ address: registry, abi: batchRegistryAbi, functionName: "getBatch", args: [batchId as Hex] })
    .catch(() => null);
  if (!chain || chain.status === BatchStatus.None) return json({ error: "not_on_chain", message: "That batch isn't on the chain yet." }, 404);
  if (chain.metadataHash.toLowerCase() !== hashMetadata(m).toLowerCase()) return json({ error: "metadata_mismatch" }, 422);
  if (chain.unitsRoot.toLowerCase() !== rootOf(leaves as Hex[]).toLowerCase()) return json({ error: "units_mismatch" }, 422);

  const id = (batchId as string).toLowerCase();
  const { error } = await db.from("batch_metadata").insert({
    batch_id: id,
    metadata_hash: chain.metadataHash,
    units_root: chain.unitsRoot,
    num_units: leaves.length,
    product_name: m.productName.trim(),
    category: m.category.trim(),
    description: m.description.trim(),
    producer_name: m.producerName.trim(),
    registrant: getAddress(chain.registrant),
    current_holder: getAddress(chain.currentHolder),
    expiry: Number(chain.expiry),
    photo: m.photo ?? null,
    register_tx: typeof txHash === "string" && /^0x[0-9a-fA-F]{64}$/.test(txHash) ? txHash : null,
  });
  if (error) {
    if (error.code === "23505") return json({ ok: true, already: true }); // already saved: fine, idempotent
    return json({ error: "db_error", message: error.message }, 500);
  }
  const { error: leafError } = await db.from("batch_unit_leaves").insert({ batch_id: id, leaves: (leaves as string[]).map((l) => l.toLowerCase()) });
  if (leafError && leafError.code !== "23505") return json({ error: "db_error", message: leafError.message }, 500);
  return json({ ok: true });
}
